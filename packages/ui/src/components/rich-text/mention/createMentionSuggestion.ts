import type { Editor, Range } from "@tiptap/core";
import type { MentionNodeAttrs } from "@tiptap/extension-mention";
import type { SuggestionOptions, SuggestionProps } from "@tiptap/suggestion";
import { createRoot, type Root } from "react-dom/client";
import { createElement, createRef } from "react";
import {
  MentionSuggestionList,
  type MentionSuggestionListHandle,
} from "./MentionSuggestionList";
import type { MentionSuggestionItem, MentionVariable } from "./types";

type SuggestionRenderHooks = NonNullable<ReturnType<NonNullable<SuggestionOptions["render"]>>>;

type CommandPayload = MentionNodeAttrs;

type ActiveMentionSession = {
  dismiss: () => void;
};

let activeMentionSession: ActiveMentionSession | null = null;

/** Closes any open @-mention menu (e.g. when switching inline ↔ workspace editor). */
export function dismissActiveMentionSuggestion(): void {
  activeMentionSession?.dismiss();
  activeMentionSession = null;
}

function registerMentionSession(dismiss: () => void): void {
  activeMentionSession?.dismiss();
  activeMentionSession = { dismiss };
}

export const MENTION_SUGGESTION_ROOT_ATTR = "data-mention-suggestion-root";

/** True when the event target is the @-mention menu (portaled outside the editor). */
export function isMentionSuggestionInteraction(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest(`[${MENTION_SUGGESTION_ROOT_ATTR}]`));
}

/** Prefer an open dialog so Radix does not treat mention clicks as "outside" and close the workspace. */
function resolveMentionPortalParent(): HTMLElement {
  const active = document.activeElement;
  if (active instanceof Element) {
    const inDialog = active.closest<HTMLElement>('[data-slot="dialog-content"]');
    if (inDialog) return inDialog;
  }
  const openDialog = document.querySelector<HTMLElement>(
    '[data-slot="dialog-content"][data-state="open"]',
  );
  return openDialog ?? document.body;
}

/** Remove whitespace-only gaps touching a mention (leftover from insert or trigger typing). */
function trimAdjacentWhitespaceAroundMention(editor: Editor, mentionFrom: number): void {
  const { state } = editor;
  const node = state.doc.nodeAt(mentionFrom);
  if (!node || node.type.name !== "contractMention") return;

  const mentionEnd = mentionFrom + node.nodeSize;
  const $pos = state.doc.resolve(mentionFrom);
  const paragraphStart = $pos.start();
  const paragraphEnd = $pos.end();

  const chain = editor.chain().focus();
  const after = state.doc.textBetween(mentionEnd, paragraphEnd);
  if (/^\s+$/.test(after)) {
    chain.deleteRange({ from: mentionEnd, to: paragraphEnd });
  }
  const before = state.doc.textBetween(paragraphStart, mentionFrom);
  if (/^\s+$/.test(before)) {
    chain.deleteRange({ from: paragraphStart, to: mentionFrom });
  }
  chain.run();
}

/**
 * Build the {@link SuggestionOptions} object for the contract-mention TipTap node.
 *
 * - Filters `getItems` against the typed query (case-insensitive on label/id/category).
 * - Renders {@link MentionSuggestionList} into a portal positioned at the caret rect.
 * - Forwards arrow / enter keypresses to the list's imperative handle for keyboard nav.
 */
export function createMentionSuggestion(
  getItems: () => MentionVariable[],
): Omit<SuggestionOptions<MentionSuggestionItem, CommandPayload>, "editor"> {
  return {
    char: "@",
    allowSpaces: false,
    startOfLine: false,
    /** Only the editor that has focus may open the menu (avoids duplicate popups when two editors are mounted). */
    allow: ({ editor }) => editor.isFocused,
    items: ({ query }) => {
      const list = getItems();
      const q = query.trim().toLowerCase();
      if (!q) return list.slice(0, 50);
      return list
        .filter((item) => {
          return (
            item.id.toLowerCase().includes(q) ||
            item.label.toLowerCase().includes(q) ||
            (item.category ?? "").toLowerCase().includes(q)
          );
        })
        .slice(0, 50);
    },
    command: ({
      editor,
      range,
      props,
    }: {
      editor: Editor;
      range: Range;
      props: CommandPayload;
    }) => {
      const nodeAfter = editor.view.state.selection.$to.nodeAfter;
      const insertRange =
        nodeAfter?.isText && nodeAfter.text?.startsWith(" ")
          ? { ...range, to: range.to + 1 }
          : range;

      editor
        .chain()
        .focus()
        .insertContentAt(insertRange, {
          type: "contractMention",
          attrs: {
            id: props.id,
            label: props.label,
          },
        })
        .run();

      trimAdjacentWhitespaceAroundMention(editor, range.from);
    },
    render: (): SuggestionRenderHooks => {
      let container: HTMLDivElement | null = null;
      let root: Root | null = null;
      const handleRef = createRef<MentionSuggestionListHandle>();
      let lastProps: SuggestionProps<MentionSuggestionItem, CommandPayload> | null = null;

      function position(props: SuggestionProps<MentionSuggestionItem, CommandPayload>) {
        if (!container) return;
        const rect = props.clientRect?.();
        if (!rect) {
          container.style.display = "none";
          return;
        }
        container.style.display = "";
        const popupWidth = 320;
        const margin = 8;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        let left = rect.left;
        if (left + popupWidth + margin > viewportWidth) {
          left = Math.max(margin, viewportWidth - popupWidth - margin);
        }
        const estimatedHeight = container.offsetHeight || 340;
        const wouldOverflow = rect.bottom + estimatedHeight + margin > viewportHeight;
        const top = wouldOverflow
          ? Math.max(margin, rect.top - estimatedHeight - 4)
          : rect.bottom + 4;
        container.style.left = `${Math.round(left)}px`;
        container.style.top = `${Math.round(top)}px`;
      }

      function render(props: SuggestionProps<MentionSuggestionItem, CommandPayload>) {
        if (!container || !root) return;
        root.render(
          createElement(MentionSuggestionList, {
            ref: handleRef,
            items: props.items,
            command: (item: MentionSuggestionItem) => props.command({ id: item.id, label: item.label }),
          }),
        );
        position(props);
      }

      function teardown() {
        lastProps = null;
        if (root) {
          const r = root;
          queueMicrotask(() => r.unmount());
          root = null;
        }
        if (container?.parentNode) {
          container.parentNode.removeChild(container);
        }
        container = null;
        if (activeMentionSession?.dismiss === teardown) {
          activeMentionSession = null;
        }
      }

      return {
        onStart: (props) => {
          if (typeof document === "undefined") return;
          dismissActiveMentionSuggestion();
          lastProps = props;
          container = document.createElement("div");
          container.setAttribute(MENTION_SUGGESTION_ROOT_ATTR, "true");
          container.style.position = "fixed";
          container.style.zIndex = "9999";
          container.style.left = "0";
          container.style.top = "0";
          container.style.pointerEvents = "auto";
          if (document.documentElement.classList.contains("dark")) {
            container.classList.add("dark");
          }
          resolveMentionPortalParent().appendChild(container);
          root = createRoot(container);
          registerMentionSession(teardown);
          render(props);
        },
        onUpdate: (props) => {
          lastProps = props;
          render(props);
        },
        onKeyDown: ({ event }) => {
          if (event.key === "Escape") {
            return false;
          }
          return handleRef.current?.onKeyDown({ event }) ?? false;
        },
        onExit: () => {
          teardown();
        },
      };
    },
  };
}

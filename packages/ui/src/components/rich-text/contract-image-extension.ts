import "@tiptap/extension-image";

import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import ImageResize from "../../vendor/tiptap-extension-resize-image/index.js";
import { setImagePositionAtPos, syncAllContractImageDomLayouts } from "./contract-image-dom";
import {
  computeImageLayoutStyles,
  getImageEditorOffset,
  isFloatingLayout,
  parseLayoutMode,
  type ContractImageLayoutAttrs,
  type ContractImageLayoutMode,
} from "./contract-image-layout";

function getSelectedImageResizeNode(editor: Editor) {
  const { selection } = editor.state;
  if (!(selection instanceof NodeSelection)) {
    return null;
  }
  const node = selection.node;
  if (node.type.name !== "imageResize") {
    return null;
  }
  return { node, pos: selection.from };
}

function collectImageZIndexes(editor: Editor): number[] {
  const zs: number[] = [];
  editor.state.doc.descendants((n) => {
    if (n.type.name === "imageResize") {
      const z = n.attrs.zIndex;
      if (typeof z === "number" && !Number.isNaN(z)) {
        zs.push(z);
      }
    }
  });
  return zs;
}

export const ContractImageResize = ImageResize.extend({
  /**
   * ProseMirror/TipTap default `draggable: true` starts native node drag on the image.
   * That consumes the gesture so our free-position pointer drag never runs.
   */
  draggable: false,
  /** Run before {@link TextAlign} so Mod+Shift+L/E/R/J align block images; return false to fall through to text. */
  priority: 1000,
  addAttributes() {
    const parent = this.parent?.() ?? {};
    const p = parent as Record<string, unknown>;
    const parentContainer = p.containerStyle;
    const parentWrapper = p.wrapperStyle;
    return {
      ...parent,
      containerStyle: {
        ...(typeof parentContainer === "object" && parentContainer != null ? parentContainer : {}),
        renderHTML(attributes: Record<string, unknown>) {
          const s = attributes.containerStyle;
          if (s == null || String(s).trim() === "") return {};
          return { containerstyle: String(s) };
        },
      },
      wrapperStyle: {
        ...(typeof parentWrapper === "object" && parentWrapper != null ? parentWrapper : {}),
        renderHTML(attributes: Record<string, unknown>) {
          const s = attributes.wrapperStyle;
          if (s == null || String(s).trim() === "") return {};
          return { wrapperstyle: String(s) };
        },
      },
      layoutMode: {
        default: "block",
        parseHTML: (element) =>
          element.getAttribute("data-layout-mode") ??
          element.closest("[data-layout-mode]")?.getAttribute("data-layout-mode") ??
          "block",
        renderHTML: (attributes) => {
          const mode = parseLayoutMode(attributes.layoutMode);
          return mode === "block" ? {} : { "data-layout-mode": mode };
        },
      },
      blockAlign: {
        default: null,
        parseHTML: (element) => {
          const raw = element.getAttribute("data-block-align")?.trim().toLowerCase();
          if (raw === "center" || raw === "right") return raw;
          return null;
        },
        renderHTML: (attributes) => {
          const a = attributes.blockAlign;
          if (a !== "center" && a !== "right") return {};
          return { "data-block-align": String(a) };
        },
      },
      posX: {
        default: 24,
        parseHTML: (element) => {
          const raw =
            element.getAttribute("data-pos-x") ??
            element.closest("[data-pos-x]")?.getAttribute("data-pos-x");
          const n = raw ? Number(raw) : 24;
          return Number.isNaN(n) ? 24 : n;
        },
        renderHTML: (attributes) => {
          if (!isFloatingLayout(parseLayoutMode(attributes.layoutMode))) return {};
          return { "data-pos-x": String(attributes.posX ?? 24) };
        },
      },
      posY: {
        default: 24,
        parseHTML: (element) => {
          const raw =
            element.getAttribute("data-pos-y") ??
            element.closest("[data-pos-y]")?.getAttribute("data-pos-y");
          const n = raw ? Number(raw) : 24;
          return Number.isNaN(n) ? 24 : n;
        },
        renderHTML: (attributes) => {
          if (!isFloatingLayout(parseLayoutMode(attributes.layoutMode))) return {};
          return { "data-pos-y": String(attributes.posY ?? 24) };
        },
      },
      zIndex: {
        default: 1,
        parseHTML: (element) => {
          const raw =
            element.getAttribute("data-z-index") ??
            element.closest("[data-z-index]")?.getAttribute("data-z-index");
          const n = raw ? Number(raw) : 1;
          return Number.isNaN(n) ? 1 : n;
        },
        renderHTML: (attributes) => ({
          "data-z-index": String(attributes.zIndex ?? 1),
        }),
      },
    };
  },

  addCommands() {
    const parent = this.parent?.() ?? {};
    return {
      ...parent,
      setImageLayout:
        (layoutMode: ContractImageLayoutMode) =>
        ({ chain, editor }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const nextAttrs: ContractImageLayoutAttrs & Record<string, unknown> = {
            ...hit.node.attrs,
            layoutMode,
          };
          const wasFloating = isFloatingLayout(parseLayoutMode(hit.node.attrs.layoutMode));
          if ((layoutMode === "front" || layoutMode === "behind") && !wasFloating) {
            const nodeDom = editor.view.nodeDOM(hit.pos);
            if (nodeDom instanceof HTMLElement) {
              const offset = getImageEditorOffset(editor.view.dom, nodeDom);
              nextAttrs.posX = offset.posX;
              nextAttrs.posY = offset.posY;
            } else {
              nextAttrs.posX = 24;
              nextAttrs.posY = 24;
            }
          }
          if (layoutMode === "front") {
            nextAttrs.zIndex = Math.max(2, ...collectImageZIndexes(editor), 1);
          }
          if (layoutMode === "behind") {
            nextAttrs.zIndex = 0;
            nextAttrs.posX = nextAttrs.posX ?? hit.node.attrs.posX ?? 24;
            nextAttrs.posY = nextAttrs.posY ?? hit.node.attrs.posY ?? 24;
          }
          if (layoutMode !== "block") {
            nextAttrs.blockAlign = null;
          }
          const styles = computeImageLayoutStyles(nextAttrs);
          const ok = chain()
            .updateAttributes("imageResize", {
              layoutMode,
              posX: nextAttrs.posX,
              posY: nextAttrs.posY,
              zIndex: nextAttrs.zIndex,
              blockAlign: nextAttrs.blockAlign ?? null,
              containerStyle: styles.containerStyle,
              wrapperStyle: styles.wrapperStyle,
            })
            .run();
          if (ok) {
            syncAllContractImageDomLayouts(editor);
          }
          return ok;
        },
      setImageBlockAlign:
        (align: "left" | "center" | "right" | "justify") =>
        ({ chain, editor }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          if (parseLayoutMode(hit.node.attrs.layoutMode) !== "block") {
            return false;
          }
          const horizontal = align === "justify" ? "left" : align;
          const blockAlign = horizontal === "left" ? null : horizontal;
          const nextAttrs = { ...hit.node.attrs, blockAlign };
          const styles = computeImageLayoutStyles(nextAttrs);
          const ok = chain()
            .updateAttributes("imageResize", {
              blockAlign,
              containerStyle: styles.containerStyle,
              wrapperStyle: styles.wrapperStyle,
            })
            .run();
          if (ok) {
            syncAllContractImageDomLayouts(editor);
          }
          return ok;
        },
      setImagePosition:
        (posX: number, posY: number) =>
        ({ editor }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          return setImagePositionAtPos(editor, hit.pos, posX, posY);
        },
      setImageZIndex:
        (zIndex: number) =>
        ({ chain, editor }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const mode = parseLayoutMode(hit.node.attrs.layoutMode);
          const styles = computeImageLayoutStyles({
            ...hit.node.attrs,
            zIndex,
            layoutMode: mode,
          });
          return chain()
            .updateAttributes("imageResize", {
              zIndex,
              containerStyle: styles.containerStyle,
              wrapperStyle: styles.wrapperStyle,
            })
            .run();
        },
      bringImageForward:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const cur = typeof hit.node.attrs.zIndex === "number" ? hit.node.attrs.zIndex : 1;
          return chain().setImageZIndex(cur + 1).run();
        },
      sendImageBackward:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const cur = typeof hit.node.attrs.zIndex === "number" ? hit.node.attrs.zIndex : 1;
          const mode = parseLayoutMode(hit.node.attrs.layoutMode);
          const min = mode === "behind" ? 0 : 1;
          return chain().setImageZIndex(Math.max(min, cur - 1)).run();
        },
      bringImageToFront:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const max = Math.max(1, ...collectImageZIndexes(editor));
          return chain().setImageZIndex(max + 1).run();
        },
      sendImageToBack:
        () =>
        ({ editor, chain }) => {
          const hit = getSelectedImageResizeNode(editor);
          if (!hit) return false;
          const mode = parseLayoutMode(hit.node.attrs.layoutMode);
          return chain().setImageZIndex(mode === "behind" ? 0 : 1).run();
        },
    };
  },

  addKeyboardShortcuts() {
    const alignSelectedBlockImage = (align: "left" | "center" | "right" | "justify") => () => {
      const { selection } = this.editor.state;
      if (
        selection instanceof NodeSelection &&
        selection.node.type.name === "imageResize" &&
        parseLayoutMode(selection.node.attrs.layoutMode) === "block"
      ) {
        return this.editor.commands.setImageBlockAlign(align);
      }
      return false;
    };
    return {
      "Mod-Shift-l": alignSelectedBlockImage("left"),
      "Mod-Shift-e": alignSelectedBlockImage("center"),
      "Mod-Shift-r": alignSelectedBlockImage("right"),
      "Mod-Shift-j": alignSelectedBlockImage("justify"),
    };
  },
});

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    contractImage: {
      setImageLayout: (layoutMode: ContractImageLayoutMode) => ReturnType;
      setImageBlockAlign: (align: "left" | "center" | "right" | "justify") => ReturnType;
      setImagePosition: (posX: number, posY: number) => ReturnType;
      setImageZIndex: (zIndex: number) => ReturnType;
      bringImageForward: () => ReturnType;
      sendImageBackward: () => ReturnType;
      bringImageToFront: () => ReturnType;
      sendImageToBack: () => ReturnType;
    };
  }
}

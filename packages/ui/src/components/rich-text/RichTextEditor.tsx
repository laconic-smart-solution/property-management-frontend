import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import TextAlign from "@tiptap/extension-text-align";
import type { Editor } from "@tiptap/react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ContractImageResize } from "./contract-image-extension";
import { useContractImageFreeDrag } from "./use-contract-image-free-drag";
import { useContractImageLayoutDomSync } from "./use-contract-image-layout-dom-sync";
import { RichTextImageLayoutPanel } from "./RichTextImageLayoutPanel";
import { PluginKey } from "@tiptap/pm/state";
import { ContractMention } from "./mention/ContractMentionExtension";
import { createMentionSuggestion } from "./mention/createMentionSuggestion";
import type { MentionVariable } from "./mention/types";
import { useCallback, useEffect, useMemo, useRef, type CSSProperties } from "react";
import {
  extractImageFileFromFileList,
  extractImageFromClipboard,
} from "../../lib/rich-text-clipboard-image";
import { showToast } from "../../lib/show-toast";
import { normalizeEmptyRichHtml } from "../../lib/sanitize-rich-text-html";
import { cn } from "../../lib/utils";
import { RichTextEditorToolbar } from "./RichTextEditorToolbar";

export type RichTextEditorVariant = "compact" | "workspace";

export type RichTextEditorPageSize = "A4" | "A5" | "LETTER";

/**
 * Editor canvas widths (workspace variant only). Match the PDF backend's content width
 * per page size 1:1 (see AdditionalFormPdfPageSize.java). Because canvas width equals the
 * PDF content width, RichHtmlLayoutNormalizer scales by 1.0 — image position and size
 * in workspace render at the same pixels in the printed PDF. True WYSIWYG.
 */
const WORKSPACE_PAGE_CANVAS_WIDTHS: Record<RichTextEditorPageSize, number> = {
  A4: 688,
  A5: 454,
  LETTER: 614,
};

/** Page aspect (height / width) at portrait orientation — for the visible "page" min-height. */
const WORKSPACE_PAGE_ASPECTS: Record<RichTextEditorPageSize, number> = {
  A4: 297 / 210,
  A5: 210 / 148,
  LETTER: 11 / 8.5,
};

export type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  variant?: RichTextEditorVariant;
  /** Upload handler; returned URL is used as `<img src>`. Enables image toolbar, paste, and drop. */
  onUploadImage?: (file: File) => Promise<string>;
  /** When false, hides the formatting toolbar (e.g. read-only preview shell). */
  showToolbar?: boolean;
  /**
   * Workspace-only. Constrains the editor canvas to the PDF content width for the chosen
   * page size so every pixel placed here lands on the same pixel in the printed PDF.
   */
  pageSize?: RichTextEditorPageSize;
  /**
   * When provided, typing `@` opens a picker offering these variables. The selected
   * variable is inserted as a non-editable chip; the backend PDF exporter resolves
   * the token to the live contract value at render time.
   */
  mentionVariables?: MentionVariable[];
};

/**
 * Annotate raw editor HTML with the workspace canvas width so the PDF normalizer
 * (RichHtmlLayoutNormalizer.java) can scale image positions back down to the PDF
 * content width. The backend uses a regex match against the body HTML — any
 * element-level attribute is sufficient.
 */
function annotateCanvasWidth(html: string, canvasWidth: number | null): string {
  if (!html || canvasWidth == null || canvasWidth <= 0) return html;
  if (!/<img/i.test(html)) return html;
  // Backend sanitizer only preserves this attribute on <img>, so annotate each image tag.
  return html.replace(/<img\b[^>]*>/gi, (imgTag) => {
    if (/data-layout-canvas-width=["']\d+["']/i.test(imgTag)) {
      return imgTag.replace(
        /data-layout-canvas-width=["']\d+["']/gi,
        `data-layout-canvas-width="${canvasWidth}"`,
      );
    }
    return imgTag.replace(/<img\b/i, `<img data-layout-canvas-width="${canvasWidth}"`);
  });
}

const EDITOR_STYLES = `
  .tiptap {
    position: relative;
    overflow: visible;
  }
  .tiptap .mention-chip {
    display: inline;
    vertical-align: baseline;
    background-color: hsl(var(--primary) / 0.12);
    color: hsl(var(--primary));
    padding: 0 0.2em;
    border-radius: 0.25rem;
    border: 1px solid hsl(var(--primary) / 0.25);
    font-weight: 500;
    font-size: 0.92em;
    line-height: inherit;
    margin: 0;
    white-space: nowrap;
    user-select: all;
    cursor: default;
  }
  .tiptap .mention-chip[data-selected="true"],
  .tiptap .mention-chip.ProseMirror-selectednode {
    outline: 2px solid hsl(var(--primary));
    outline-offset: 1px;
  }
  .tiptap .image-resize-wrapper,
  .tiptap [data-node-view-wrapper] {
    max-width: 100%;
  }
  /* Floating contract images: column max-width would trap wide frames; drag uses full canvas */
  .tiptap [data-contract-image-float="true"] {
    max-width: none !important;
    /* Touchscreens treat drag-on-image as scroll without this — blocks free-position drag */
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    -webkit-user-drag: none;
  }
  .tiptap [data-contract-image-float="true"] img {
    max-width: none !important;
    touch-action: none;
    -webkit-user-drag: none;
    user-select: none;
    -webkit-user-select: none;
  }
  .tiptap img {
    max-width: 100%;
    height: auto;
  }
  /* Text above "behind text" images without trapping absolute images inside one paragraph */
  .tiptap p,
  .tiptap h1,
  .tiptap h2,
  .tiptap ul,
  .tiptap ol,
  .tiptap blockquote {
    z-index: 1;
  }
  .tiptap [data-contract-image-float] {
    cursor: grab;
  }
  .tiptap [data-contract-image-float]:active {
    cursor: grabbing;
  }
  /* Image resize handles above body text; paragraph text-align is separate from image float */
  .tiptap [data-resize-image-ui="resize-handle"] {
    z-index: 5;
    box-sizing: border-box;
    background: hsl(var(--background));
  }
  .tiptap p,
  .tiptap h1,
  .tiptap h2 {
    overflow: visible;
  }
`;

const PLACEHOLDER_STYLES = `
  .tiptap p.is-empty::before {
    color: hsl(var(--muted-foreground));
    content: attr(data-placeholder);
    float: left;
    height: 0;
    pointer-events: none;
  }
  .tiptap.is-editor-empty p.is-empty:first-child::before {
    color: hsl(var(--muted-foreground));
    content: attr(data-placeholder);
    float: left;
    height: 0;
    pointer-events: none;
  }
`;

function imageInsertErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return "Could not add the image. Try the toolbar image button or a smaller file.";
}

/**
 * Controlled HTML editor (TipTap StarterKit) for long-form answers; pair with {@link sanitizeRichTextHtml} on render.
 */
export function RichTextEditor({
  value,
  onChange,
  onBlur,
  placeholder,
  disabled = false,
  invalid = false,
  className,
  variant = "compact",
  onUploadImage,
  showToolbar = true,
  pageSize,
  mentionVariables,
}: RichTextEditorProps) {
  const pageCanvasWidth =
    variant === "workspace" && pageSize ? WORKSPACE_PAGE_CANVAS_WIDTHS[pageSize] : null;
  const pageMinHeight =
    pageCanvasWidth != null && pageSize
      ? Math.round(pageCanvasWidth * WORKSPACE_PAGE_ASPECTS[pageSize])
      : null;
  const onUploadImageRef = useRef(onUploadImage);
  onUploadImageRef.current = onUploadImage;

  // Stable ref so the suggestion plugin always reads the latest list without re-creating extensions on every render.
  const mentionVariablesRef = useRef<MentionVariable[]>(mentionVariables ?? []);
  mentionVariablesRef.current = mentionVariables ?? [];
  const mentionsEnabled = (mentionVariables?.length ?? 0) > 0;
  const mentionExtension = useMemo(() => {
    if (!mentionsEnabled) return null;
    // Per-editor PluginKey so multiple RichTextEditor instances (e.g. inline + workspace)
    // do not share suggestion state — otherwise both popups can appear at once.
    const pluginKey = new PluginKey(
      `contractMention-${Math.random().toString(36).slice(2, 10)}`,
    );
    return ContractMention.configure({
      HTMLAttributes: {
        class: "mention-chip",
        "data-type": "mention",
      },
      suggestion: {
        ...createMentionSuggestion(() => mentionVariablesRef.current),
        pluginKey,
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mentionsEnabled]);

  const editorRef = useRef<Editor | null>(null);

  const insertImagePayload = useCallback(
    async (payload: ReturnType<typeof extractImageFromClipboard>) => {
      const ed = editorRef.current;
      if (!ed || !payload) return;

      try {
        let src: string;
        if (payload.kind === "url") {
          src = payload.src;
        } else {
          const upload = onUploadImageRef.current;
          if (!upload) {
            showToast.error({
              title: "Image paste unavailable",
              description: "Image upload is not configured for this field.",
            });
            return;
          }
          src = await upload(payload.file);
        }
        ed.chain().focus().setImage({ src }).run();
      } catch (error) {
        showToast.error({
          title: "Could not paste image",
          description: imageInsertErrorMessage(error),
        });
      }
    },
    [],
  );

  const insertImageFromFile = useCallback(
    async (file: File) => {
      await insertImagePayload({ kind: "file", file });
    },
    [insertImagePayload],
  );

  const editor = useEditor(
    {
      immediatelyRender: false,
      editable: !disabled,
      extensions: [
        StarterKit.configure({
          heading: { levels: [2] },
          bulletList: { HTMLAttributes: { class: "list-disc pl-5 my-1" } },
          orderedList: { HTMLAttributes: { class: "list-decimal pl-5 my-1" } },
        }),
        TextAlign.configure({
          types: ["heading", "paragraph"],
          alignments: ["left", "center", "right", "justify"],
          defaultAlignment: null,
        }),
        TextStyle,
        FontFamily,
        FontSize,
        Color,
        Highlight.configure({ multicolor: true }),
        ContractImageResize.configure({
          inline: false,
          allowBase64: false,
          minWidth: 80,
          maxWidth: pageCanvasWidth ?? (variant === "workspace" ? 1400 : 640),
          HTMLAttributes: {
            class: "rounded-md",
          },
        }),
        Placeholder.configure({
          placeholder: placeholder ?? "Write your answer…",
          showOnlyWhenEditable: true,
          showOnlyCurrent: true,
        }),
        ...(mentionExtension ? [mentionExtension] : []),
      ],
      content: value || "",
      onUpdate: ({ editor: ed }) => {
        const html = normalizeEmptyRichHtml(ed.getHTML());
        onChange(annotateCanvasWidth(html, pageCanvasWidth));
      },
      onCreate: ({ editor: ed }) => {
        editorRef.current = ed;
      },
      onDestroy: () => {
        editorRef.current = null;
      },
      editorProps: {
        attributes: {
          class: cn(
            "tiptap px-3 py-2 leading-relaxed text-foreground focus:outline-none",
            "[&:focus-visible]:shadow-none [&:focus-visible]:ring-0 [&:focus-visible]:ring-offset-0",
            variant === "workspace"
              ? pageCanvasWidth != null
                ? "text-base"
                : "min-h-[calc(100vh-10rem)] pb-[40vh] text-base"
              : "min-h-[160px] text-sm",
          ),
          "aria-multiline": "true",
          role: "textbox",
        },
        handleDrop: (_view, event, _slice, moved) => {
          if (moved) return false;
          const file = extractImageFileFromFileList(event.dataTransfer?.files ?? []);
          if (!file) return false;
          event.preventDefault();
          void insertImageFromFile(file);
          return true;
        },
      },
    },
    [placeholder, variant, insertImageFromFile, pageCanvasWidth, mentionExtension],
  );

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useContractImageLayoutDomSync(editor);
  useContractImageFreeDrag(editor);

  /** Capture-phase paste so we run before ProseMirror default (which strips non-base64 images). */
  useEffect(() => {
    if (!editor || editor.isDestroyed) return;

    const onPaste = (event: ClipboardEvent) => {
      const payload = extractImageFromClipboard(event.clipboardData);
      if (!payload) return;

      event.preventDefault();
      event.stopPropagation();

      void insertImagePayload(payload);
    };

    const dom = editor.view.dom;
    dom.addEventListener("paste", onPaste, true);
    return () => {
      dom.removeEventListener("paste", onPaste, true);
    };
  }, [editor, insertImagePayload]);

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor || !onBlur) return;
    const cb = (): void => {
      onBlur();
    };
    editor.on("blur", cb);
    return () => {
      editor.off("blur", cb);
    };
  }, [editor, onBlur]);

  useEffect(() => {
    if (!editor || editor.isDestroyed) return;
    const v = value ?? "";
    const curHtml = editor.getHTML();
    const vEmpty = normalizeEmptyRichHtml(v) === "";
    const curEmpty = normalizeEmptyRichHtml(curHtml) === "";
    if (vEmpty && curEmpty) return;
    if (!vEmpty && curEmpty) {
      editor.commands.setContent(v, { emitUpdate: false });
      return;
    }
    if (vEmpty && !curEmpty) {
      editor.commands.setContent("", { emitUpdate: false });
      return;
    }
    if (v !== curHtml) {
      editor.commands.setContent(v, { emitUpdate: false });
    }
  }, [editor, value]);

  const pageStyle: CSSProperties | undefined =
    pageCanvasWidth != null
      ? {
          width: pageCanvasWidth,
          minHeight: pageMinHeight ?? undefined,
          marginLeft: "auto",
          marginRight: "auto",
          flexShrink: 0,
        }
      : undefined;

  return (
    <div className={cn(className)}>
      <style>{EDITOR_STYLES}{PLACEHOLDER_STYLES}</style>
      <div
        className={cn(
          "overflow-visible rounded-lg border bg-background shadow-sm transition-[border-color,box-shadow]",
          invalid ? "border-destructive" : "border-stone-200 dark:border-border",
          !disabled &&
            !invalid &&
            "focus-within:border-stone-300 dark:focus-within:border-stone-500",
          disabled ? "opacity-90" : "",
          variant === "workspace" && "rounded-xl",
        )}
        style={pageStyle}
      >
        {editor?.isEditable && showToolbar ? (
          <>
            <RichTextEditorToolbar
              editor={editor}
              disabled={disabled}
              onUploadImage={onUploadImage}
            />
            <RichTextImageLayoutPanel editor={editor} disabled={disabled} />
          </>
        ) : null}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

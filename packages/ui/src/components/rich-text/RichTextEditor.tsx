import { Color, FontFamily, FontSize, TextStyle } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Strikethrough,
  Undo2,
} from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { normalizeEmptyRichHtml } from "../../lib/sanitize-rich-text-html";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { RichTextToolbarColors } from "./RichTextToolbarColors";
import { RichTextToolbarFont } from "./RichTextToolbarFont";

export type RichTextEditorProps = {
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
};

function ToolbarButton({
  pressed,
  onClick,
  disabled,
  ariaLabel,
  children,
}: {
  pressed?: boolean;
  onClick: () => void;
  disabled?: boolean;
  ariaLabel: string;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant={pressed ? "secondary" : "ghost"}
      size="icon"
      className={cn(
        "size-8 shrink-0",
        pressed ? "bg-muted" : "",
        /** Keep toolbar focus accents neutral — avoid theme gold ring */
        "focus-visible:border-transparent focus-visible:ring-[2px] focus-visible:ring-stone-300/50 dark:focus-visible:ring-stone-500/50",
      )}
      aria-label={ariaLabel}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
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
}: RichTextEditorProps) {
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
        TextStyle,
        FontFamily,
        FontSize,
        Color,
        Highlight.configure({ multicolor: true }),
        Placeholder.configure({
          placeholder: placeholder ?? "Write your answer…",
          showOnlyWhenEditable: true,
          showOnlyCurrent: true,
        }),
      ],
      content: value || "",
      onUpdate: ({ editor: ed }) => {
        onChange(normalizeEmptyRichHtml(ed.getHTML()));
      },
      editorProps: {
        attributes: {
          class: cn(
            "tiptap min-h-[140px] px-3 py-2 text-sm leading-relaxed text-foreground",
            "focus:outline-none",
            /** Neutral caret area — avoids gold `--ring` looking like a toolbar divider */
            "[&:focus-visible]:shadow-none [&:focus-visible]:ring-0 [&:focus-visible]:ring-offset-0",
          ),
          "aria-multiline": "true",
          role: "textbox",
        },
      },
    },
    [placeholder],
  );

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

  return (
    <div className={cn(className)}>
      <style>{`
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
      `}</style>
      <div
        className={cn(
          "overflow-hidden rounded-lg border bg-background shadow-sm transition-[border-color,box-shadow]",
          invalid ? "border-destructive" : "border-stone-200 dark:border-border",
          !disabled &&
            !invalid &&
            "focus-within:border-stone-300 dark:focus-within:border-stone-500",
          disabled ? "opacity-90" : "",
        )}
      >
        {editor?.isEditable ? (
          <div
            role="toolbar"
            aria-label="Text formatting"
            className="flex flex-wrap gap-0.5 border-b border-stone-200 bg-stone-50/90 p-1.5 dark:border-border dark:bg-muted/50"
          >
            <ToolbarButton
              ariaLabel="Bold"
              pressed={editor.isActive("bold")}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleBold().run()}
            >
              <Bold className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              ariaLabel="Italic"
              pressed={editor.isActive("italic")}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleItalic().run()}
            >
              <Italic className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              ariaLabel="Strikethrough"
              pressed={editor.isActive("strike")}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleStrike().run()}
            >
              <Strikethrough className="size-3.5" />
            </ToolbarButton>
            <RichTextToolbarFont editor={editor} disabled={disabled} />
            <RichTextToolbarColors editor={editor} disabled={disabled} />
            <ToolbarButton
              ariaLabel="Heading 2"
              pressed={editor.isActive("heading", { level: 2 })}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            >
              <Heading2 className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              ariaLabel="Bulleted list"
              pressed={editor.isActive("bulletList")}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleBulletList().run()}
            >
              <List className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              ariaLabel="Numbered list"
              pressed={editor.isActive("orderedList")}
              disabled={disabled}
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
            >
              <ListOrdered className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              ariaLabel="Undo"
              disabled={disabled || !editor.can().undo()}
              onClick={() => editor.chain().focus().undo().run()}
            >
              <Undo2 className="size-3.5" />
            </ToolbarButton>
            <ToolbarButton
              ariaLabel="Redo"
              disabled={disabled || !editor.can().redo()}
              onClick={() => editor.chain().focus().redo().run()}
            >
              <Redo2 className="size-3.5" />
            </ToolbarButton>
          </div>
        ) : null}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}

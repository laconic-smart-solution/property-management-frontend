import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Heading2,
  ImagePlus,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Strikethrough,
  Undo2,
} from "lucide-react";
import { useRef, type ReactNode } from "react";
import { showToast } from "../../lib/show-toast";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { RichTextToolbarColors } from "./RichTextToolbarColors";
import { RichTextToolbarFont } from "./RichTextToolbarFont";
import { parseBlockAlign, parseLayoutMode } from "./contract-image-layout";

export function ToolbarButton({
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

export type RichTextEditorToolbarProps = {
  editor: Editor;
  disabled?: boolean;
  onUploadImage?: (file: File) => Promise<string>;
};

function currentTextAlign(editor: Editor): "left" | "center" | "right" | "justify" {
  if (editor.isActive({ textAlign: "justify" })) return "justify";
  if (editor.isActive({ textAlign: "right" })) return "right";
  if (editor.isActive({ textAlign: "center" })) return "center";
  return "left";
}

/** Block (“In line”) images are not inside paragraphs — paragraph text-align does not move them; use per-image alignment instead. */
function currentToolbarTextAlign(editor: Editor): "left" | "center" | "right" | "justify" {
  const { selection } = editor.state;
  if (selection instanceof NodeSelection && selection.node.type.name === "imageResize") {
    if (parseLayoutMode(selection.node.attrs.layoutMode) === "block") {
      const h = parseBlockAlign(selection.node.attrs.blockAlign);
      if (h === "center") return "center";
      if (h === "right") return "right";
      return "left";
    }
  }
  return currentTextAlign(editor);
}

function applyTextAlign(editor: Editor, align: "left" | "center" | "right" | "justify") {
  const { selection } = editor.state;
  if (
    selection instanceof NodeSelection &&
    selection.node.type.name === "imageResize" &&
    parseLayoutMode(selection.node.attrs.layoutMode) === "block"
  ) {
    if (editor.chain().focus().setImageBlockAlign(align).run()) {
      return;
    }
  }
  editor.chain().focus().setTextAlign(align).run();
}

export function RichTextEditorToolbar({
  editor,
  disabled = false,
  onUploadImage,
}: RichTextEditorToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const align = currentToolbarTextAlign(editor);

  const insertImageFromFile = async (file: File) => {
    if (!onUploadImage) return;
    try {
      const src = await onUploadImage(file);
      editor.chain().focus().setImage({ src }).run();
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : "Could not upload the image.";
      showToast.error({ title: "Could not insert image", description: message });
    }
  };

  return (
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
        ariaLabel="Align left"
        pressed={align === "left"}
        disabled={disabled}
        onClick={() => applyTextAlign(editor, "left")}
      >
        <AlignLeft className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        ariaLabel="Align center"
        pressed={align === "center"}
        disabled={disabled}
        onClick={() => applyTextAlign(editor, "center")}
      >
        <AlignCenter className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        ariaLabel="Align right"
        pressed={align === "right"}
        disabled={disabled}
        onClick={() => applyTextAlign(editor, "right")}
      >
        <AlignRight className="size-3.5" />
      </ToolbarButton>
      <ToolbarButton
        ariaLabel="Justify"
        pressed={align === "justify"}
        disabled={disabled}
        onClick={() => applyTextAlign(editor, "justify")}
      >
        <AlignJustify className="size-3.5" />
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
      {onUploadImage ? (
        <>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) {
                void insertImageFromFile(file);
              }
            }}
          />
          <ToolbarButton
            ariaLabel="Insert image"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlus className="size-3.5" />
          </ToolbarButton>
        </>
      ) : null}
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
  );
}

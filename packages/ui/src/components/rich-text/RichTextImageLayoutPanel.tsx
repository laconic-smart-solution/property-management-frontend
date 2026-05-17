import { NodeSelection } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Layers,
  Move,
} from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  isFloatingLayout,
  parseLayoutMode,
  type ContractImageLayoutMode,
} from "./contract-image-layout";

const LAYOUT_OPTIONS: { value: ContractImageLayoutMode; label: string }[] = [
  { value: "block", label: "In line" },
  { value: "wrap-left", label: "Wrap left" },
  { value: "wrap-right", label: "Wrap right" },
  { value: "center", label: "Center" },
  { value: "front", label: "In front of text" },
  { value: "behind", label: "Behind text" },
];

export type RichTextImageLayoutPanelProps = {
  editor: Editor;
  disabled?: boolean;
  className?: string;
};

export function RichTextImageLayoutPanel({
  editor,
  disabled = false,
  className,
}: RichTextImageLayoutPanelProps) {
  const imageState = useEditorState({
    editor,
    selector: (ctx) => {
      const { selection } = ctx.editor.state;
      if (!(selection instanceof NodeSelection)) {
        return null;
      }
      const node = selection.node;
      if (node.type.name !== "imageResize") {
        return null;
      }
      return {
        layoutMode: parseLayoutMode(node.attrs.layoutMode),
        zIndex: typeof node.attrs.zIndex === "number" ? node.attrs.zIndex : 1,
      };
    },
  });

  if (!imageState) {
    return null;
  }

  const floating = isFloatingLayout(imageState.layoutMode);

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-2 border-b border-stone-200 bg-muted/40 px-2 py-1.5 dark:border-border",
        className,
      )}
      role="toolbar"
      aria-label="Image layout"
    >
      <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <Layers className="size-3.5" />
        Image
      </span>
      <Select
        value={imageState.layoutMode}
        disabled={disabled}
        onValueChange={(value) => {
          editor.chain().focus(undefined, { scrollIntoView: false }).setImageLayout(value as ContractImageLayoutMode).run();
        }}
      >
        <SelectTrigger className="h-8 w-[min(100%,11.5rem)] text-xs">
          <SelectValue placeholder="Layout" />
        </SelectTrigger>
        <SelectContent>
          {LAYOUT_OPTIONS.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="text-xs">
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className="flex flex-wrap items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={disabled}
          aria-label="Bring forward"
          title="Bring forward"
          onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).bringImageForward().run()}
        >
          <ArrowUp className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={disabled}
          aria-label="Send backward"
          title="Send backward"
          onClick={() => editor.chain().focus().sendImageBackward().run()}
        >
          <ArrowDown className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={disabled}
          aria-label="Bring to front"
          title="Bring to front"
          onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).bringImageToFront().run()}
        >
          <ArrowUpToLine className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8"
          disabled={disabled}
          aria-label="Send to back"
          title="Send to back"
          onClick={() => editor.chain().focus(undefined, { scrollIntoView: false }).sendImageToBack().run()}
        >
          <ArrowDownToLine className="size-3.5" />
        </Button>
      </div>
      <span className="flex items-center gap-1 text-xs text-muted-foreground">
        <Move className="size-3.5 shrink-0" />
        {floating
          ? "Drag anywhere in the page"
          : "Drag the image to place it freely (switches to In front of text)"}
      </span>
    </div>
  );
}

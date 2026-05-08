import type { Editor } from "@tiptap/core";
import { useEffect, useReducer } from "react";
import { cn } from "../../lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";

type Props = {
  editor: Editor | null;
  disabled?: boolean;
};

const RICH_TEXT_FONT_CSS = {
  calibri: "Calibri, 'Calibri Light', sans-serif",
  arial: "Arial, Helvetica, sans-serif",
  times: "'Times New Roman', Times, serif",
} as const;

const FF_OPTIONS: ReadonlyArray<{ id: string; label: string; css: string | null }> = [
  { id: "default", label: "Font", css: null },
  { id: "calibri", label: "Calibri", css: RICH_TEXT_FONT_CSS.calibri },
  { id: "arial", label: "Arial", css: RICH_TEXT_FONT_CSS.arial },
  { id: "times", label: "Times New Roman", css: RICH_TEXT_FONT_CSS.times },
];

const SIZE_OPTIONS: ReadonlyArray<{ id: string; label: string; css: string | null }> = [
  { id: "default", label: "Size", css: null },
  { id: "10", label: "10", css: "10px" },
  { id: "11", label: "11", css: "11px" },
  { id: "12", label: "12", css: "12px" },
  { id: "14", label: "14", css: "14px" },
  { id: "16", label: "16", css: "16px" },
  { id: "18", label: "18", css: "18px" },
  { id: "20", label: "20", css: "20px" },
  { id: "24", label: "24", css: "24px" },
];

function detectFontFamilyId(raw: string | undefined | null): string {
  const t = (raw ?? "").trim().toLowerCase();
  if (!t) return "default";
  if (t.includes("calibri")) return "calibri";
  if (t.includes("arial")) return "arial";
  if (t.includes("times new roman") || (t.includes("times") && t.includes("roman")))
    return "times";
  return "default";
}

function detectFontSizeId(raw: string | undefined | null): string {
  const t = (raw ?? "").trim().toLowerCase().replace(/\s/g, "");
  if (!t) return "default";
  const hit = SIZE_OPTIONS.find((o) => o.css && t === o.css.toLowerCase());
  return hit?.id ?? "default";
}

export function RichTextToolbarFont({ editor, disabled }: Props) {
  const [, tick] = useReducer((n: number) => n + 1, 0);

  useEffect(() => {
    if (!editor) return;
    const onChange = (): void => {
      tick();
    };
    editor.on("selectionUpdate", onChange);
    editor.on("transaction", onChange);
    return () => {
      editor.off("selectionUpdate", onChange);
      editor.off("transaction", onChange);
    };
  }, [editor]);

  if (!editor || disabled) return null;

  const attrs = editor.getAttributes("textStyle") as {
    fontFamily?: string | null;
    fontSize?: string | null;
  };
  const ffId = detectFontFamilyId(attrs.fontFamily ?? undefined);
  const szId = detectFontSizeId(attrs.fontSize ?? undefined);

  return (
    <>
      <div
        className="mx-0.5 h-6 w-px shrink-0 self-center bg-stone-200 dark:bg-border"
        aria-hidden
      />
      <Select
        value={ffId}
        onValueChange={(id) => {
          const opt = FF_OPTIONS.find((o) => o.id === id);
          if (!opt?.css) {
            editor.chain().focus().unsetFontFamily().run();
          } else {
            editor.chain().focus().setFontFamily(opt.css).run();
          }
        }}
      >
        <SelectTrigger
          size="sm"
          disabled={disabled}
          aria-label="Font family"
          className={cn(
            "h-8 min-w-[7.25rem] max-w-[9.5rem] px-2 text-xs font-normal",
            "border-stone-200 bg-white shadow-none dark:border-border dark:bg-background",
            "focus-visible:border-transparent focus-visible:ring-[2px] focus-visible:ring-stone-300/50 dark:focus-visible:ring-stone-500/50",
          )}
        >
          <SelectValue placeholder="Font" />
        </SelectTrigger>
        <SelectContent position="popper" className="z-[100]">
          <SelectItem value="default" className="text-xs text-muted-foreground">
            Default
          </SelectItem>
          {FF_OPTIONS.filter((o) => o.css).map((o) => (
            <SelectItem key={o.id} value={o.id} className="text-xs">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={szId}
        onValueChange={(id) => {
          const opt = SIZE_OPTIONS.find((o) => o.id === id);
          if (!opt?.css) {
            editor.chain().focus().unsetFontSize().run();
          } else {
            editor.chain().focus().setFontSize(opt.css).run();
          }
        }}
      >
        <SelectTrigger
          size="sm"
          disabled={disabled}
          aria-label="Font size"
          className={cn(
            "h-8 min-w-[5.5rem] max-w-[6.5rem] px-2 text-xs font-normal",
            "border-stone-200 bg-white shadow-none dark:border-border dark:bg-background",
            "focus-visible:border-transparent focus-visible:ring-[2px] focus-visible:ring-stone-300/50 dark:focus-visible:ring-stone-500/50",
          )}
        >
          <SelectValue placeholder="Size" />
        </SelectTrigger>
        <SelectContent position="popper" className="z-[100]">
          <SelectItem value="default" className="text-xs text-muted-foreground">
            Default
          </SelectItem>
          {SIZE_OPTIONS.filter((o) => o.css).map((o) => (
            <SelectItem key={o.id} value={o.id} className="text-xs">
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  );
}

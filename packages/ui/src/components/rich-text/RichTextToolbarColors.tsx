import type { Editor } from "@tiptap/core";
import { Highlighter, Palette } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

type Props = {
  editor: Editor | null;
  disabled?: boolean;
};

const DEFAULT_HI = "#fef08a";

/** Preset inks (theme-friendly). Default = inherit → use {@link unsetColor}. */
const TEXT_COLOR_PRESETS: Array<{ key: string; hex: string }> = [
  { key: "ink", hex: "#1c1917" },
  { key: "muted", hex: "#57534e" },
  { key: "brown", hex: "#78350f" },
  { key: "rose", hex: "#be123c" },
  { key: "orange", hex: "#c2410c" },
  { key: "amber", hex: "#b45309" },
  { key: "lime", hex: "#3f6212" },
  { key: "green", hex: "#15803d" },
  { key: "teal", hex: "#0f766e" },
  { key: "blue", hex: "#1d4ed8" },
  { key: "violet", hex: "#5b21b6" },
  { key: "purple", hex: "#6b21a8" },
];

const HIGHLIGHT_PRESETS: Array<{ key: string; hex: string }> = [
  { key: "yellow", hex: "#fef08a" },
  { key: "peach", hex: "#fed7aa" },
  { key: "mint", hex: "#bbf7d0" },
  { key: "sky", hex: "#bae6fd" },
  { key: "lavender", hex: "#ddd6fe" },
  { key: "pink", hex: "#fbcfe8" },
];

function colorInputValue(raw: string | undefined, fallback: string): string {
  const t = (raw ?? "").trim();
  if (/^#[0-9a-f]{6}$/i.test(t)) return t;
  if (/^#[0-9a-f]{3}$/i.test(t)) return t;
  return fallback;
}

export function RichTextToolbarColors({ editor, disabled }: Props) {
  const [tcOpen, setTcOpen] = useState(false);
  const [hiOpen, setHiOpen] = useState(false);
  const [customText, setCustomText] = useState("#1c1917");
  const [customHi, setCustomHi] = useState(DEFAULT_HI);

  useEffect(() => {
    if (!tcOpen || !editor) return;
    const fromEditor = editor.getAttributes("textStyle")?.color as string | undefined;
    if (fromEditor && /^#?[0-9a-f]{3,8}$/i.test(fromEditor.trim())) {
      const normalized = fromEditor.startsWith("#") ? fromEditor : `#${fromEditor}`;
      setCustomText(colorInputValue(normalized, "#1c1917"));
    }
  }, [tcOpen, editor]);

  useEffect(() => {
    if (!hiOpen || !editor) return;
    const c = editor.getAttributes("highlight")?.color as string | undefined;
    if (c?.trim()) setCustomHi(colorInputValue(c, DEFAULT_HI));
  }, [hiOpen, editor]);

  if (!editor || disabled) return null;

  const ed = editor;

  const attrs = ed.getAttributes("textStyle") as { color?: string | null };
  const textColActive = !!attrs?.color?.toString().trim();
  const hiAttrs = ed.getAttributes("highlight") as { color?: string | null };
  const hiActive = !!hiAttrs?.color?.toString().trim();

  function applyTextColor(hex: string) {
    ed.chain().focus().setColor(hex).run();
  }

  function applyHighlight(hex: string) {
    ed.chain().focus().setHighlight({ color: hex }).run();
  }

  return (
    <>
      <div
        className="mx-0.5 h-6 w-px shrink-0 self-center bg-stone-200 dark:bg-border"
        aria-hidden
      />
      <Popover open={tcOpen} onOpenChange={setTcOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant={textColActive ? "secondary" : "ghost"}
            size="icon"
            className={cn(
              "size-8 shrink-0",
              textColActive ? "bg-muted" : "",
              "focus-visible:border-transparent focus-visible:ring-[2px] focus-visible:ring-stone-300/50 dark:focus-visible:ring-stone-500/50",
            )}
            aria-label="Text color"
          >
            <Palette className="size-3.5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-56 space-y-3 p-3" align="start">
          <p className="text-xs font-medium text-foreground">Text color</p>
          <div className="grid grid-cols-6 gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-7 border-dashed text-[10px] font-medium"
              title="Default (inherit)"
              onClick={() => {
                ed.chain().focus().unsetColor().run();
                setTcOpen(false);
              }}
            >
              A
            </Button>
            {TEXT_COLOR_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                title={p.key}
                className="size-7 rounded-md border border-stone-200 shadow-sm dark:border-border"
                style={{ backgroundColor: p.hex }}
                onClick={() => {
                  applyTextColor(p.hex);
                  setTcOpen(false);
                }}
              />
            ))}
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Custom</Label>
            <input
              type="color"
              value={colorInputValue(customText, "#1c1917")}
              onChange={(e) => {
                const v = e.target.value;
                setCustomText(v);
                applyTextColor(v);
              }}
              className="h-9 w-full cursor-pointer rounded-md border border-input bg-background"
              aria-label="Pick custom text color"
            />
          </div>
        </PopoverContent>
      </Popover>

      <Popover open={hiOpen} onOpenChange={setHiOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant={hiActive ? "secondary" : "ghost"}
            size="icon"
            className={cn(
              "size-8 shrink-0",
              hiActive ? "bg-muted" : "",
              "focus-visible:border-transparent focus-visible:ring-[2px] focus-visible:ring-stone-300/50 dark:focus-visible:ring-stone-500/50",
            )}
            aria-label="Highlight color"
          >
            <Highlighter className="size-3.5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-52 space-y-3 p-3" align="start">
          <p className="text-xs font-medium text-foreground">Highlight</p>
          <div className="grid grid-cols-6 gap-1.5">
            {HIGHLIGHT_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                title={p.key}
                className="size-7 rounded-md border border-stone-200 dark:border-border"
                style={{ backgroundColor: p.hex }}
                onClick={() => {
                  applyHighlight(p.hex);
                  setHiOpen(false);
                }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                ed.chain().focus().unsetHighlight().run();
                setHiOpen(false);
              }}
            >
              Remove highlight
            </Button>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Custom</Label>
            <input
              type="color"
              value={colorInputValue(customHi, DEFAULT_HI)}
              onChange={(e) => {
                const v = e.target.value;
                setCustomHi(v);
                applyHighlight(v);
              }}
              className="h-9 w-full cursor-pointer rounded-md border border-input bg-background"
              aria-label="Pick custom highlight color"
            />
          </div>
        </PopoverContent>
      </Popover>
    </>
  );
}

import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  RichTextEditor,
} from "@repo/ui";
import { useEffect, useId, useMemo, useState } from "react";
import { Check } from "lucide-react";
import { isRichTextEmpty } from "../lib/html-to-text";
import type { NoteDto } from "../types";

/** Accent palette for notes. `null` = no accent (neutral card). */
export const NOTE_COLORS: { value: string | null; label: string; swatch: string }[] = [
  { value: null, label: "Default", swatch: "#e7e5e4" },
  { value: "#FDE68A", label: "Amber", swatch: "#FDE68A" },
  { value: "#BBF7D0", label: "Green", swatch: "#BBF7D0" },
  { value: "#BFDBFE", label: "Blue", swatch: "#BFDBFE" },
  { value: "#DDD6FE", label: "Violet", swatch: "#DDD6FE" },
  { value: "#FBCFE8", label: "Pink", swatch: "#FBCFE8" },
  { value: "#FECACA", label: "Rose", swatch: "#FECACA" },
];

export type NoteEditorSubmit = {
  title: string;
  contentHtml: string;
  color: string | null;
  pinned: boolean;
};

export type NoteEditorDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  /** Existing note when editing; used to seed the form. */
  note?: NoteDto | null;
  onUploadImage?: (file: File) => Promise<string>;
  onSubmit: (values: NoteEditorSubmit) => Promise<void>;
  pending?: boolean;
};

export function NoteEditorDialog({
  open,
  onOpenChange,
  mode,
  note,
  onUploadImage,
  onSubmit,
  pending = false,
}: NoteEditorDialogProps) {
  const titleId = useId();
  const [title, setTitle] = useState("");
  const [contentHtml, setContentHtml] = useState("");
  const [color, setColor] = useState<string | null>(null);
  const [pinned, setPinned] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Seed the form whenever the dialog opens (or the target note changes).
  useEffect(() => {
    if (!open) return;
    setTitle(note?.title ?? "");
    setContentHtml(note?.contentHtml ?? "");
    setColor(note?.color ?? null);
    setPinned(note?.pinned ?? false);
  }, [open, note?.id]);

  const isEmpty = useMemo(
    () => title.trim().length === 0 && isRichTextEmpty(contentHtml),
    [title, contentHtml],
  );

  const busy = pending || submitting;

  async function handleSubmit() {
    if (isEmpty || busy) return;
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        contentHtml: isRichTextEmpty(contentHtml) ? "" : contentHtml,
        color,
        pinned,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (busy ? undefined : onOpenChange(next))}>
      <DialogContent className="flex max-h-[90vh] w-full flex-col gap-4 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{mode === "create" ? "Add note" : "Edit note"}</DialogTitle>
          <DialogDescription>
            Write a rich note — headings, lists, links, and images are supported.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto pr-1">
          <div className="space-y-1.5">
            <Label htmlFor={titleId}>Title</Label>
            <Input
              id={titleId}
              value={title}
              maxLength={255}
              placeholder="Note title (optional)"
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Note</Label>
            <RichTextEditor
              value={contentHtml}
              onChange={setContentHtml}
              placeholder="Write your note…"
              onUploadImage={onUploadImage}
              disabled={busy}
            />
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-foreground">Accent color</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Accent color">
              {NOTE_COLORS.map((opt) => {
                const selected = (opt.value ?? null) === (color ?? null);
                return (
                  <button
                    key={opt.label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={opt.label}
                    title={opt.label}
                    onClick={() => setColor(opt.value)}
                    className={`flex size-7 items-center justify-center rounded-full border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                      selected ? "border-foreground" : "border-border hover:border-foreground/40"
                    }`}
                    style={{ backgroundColor: opt.swatch }}
                  >
                    {selected ? (
                      <Check className="size-3.5 text-foreground/80" aria-hidden />
                    ) : null}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-foreground">
            <Checkbox
              checked={pinned}
              onCheckedChange={(next) => setPinned(next === true)}
            />
            Pin this note to the top
          </label>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="button" disabled={isEmpty || busy} onClick={() => void handleSubmit()}>
            {busy
              ? mode === "create"
                ? "Adding…"
                : "Saving…"
              : mode === "create"
                ? "Add note"
                : "Save changes"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

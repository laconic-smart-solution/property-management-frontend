import { Button } from "@repo/ui";
import { Pencil, Pin, PinOff, Trash2, User as UserIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatNoteTimestamp } from "../lib/format-date";
import { isRichTextEmpty } from "../lib/html-to-text";
import { NoteRichTextContent } from "./NoteRichTextContent";
import type { NoteDto } from "../types";

/** Collapsed body height (px) before the "Show more" affordance appears. */
const COLLAPSED_MAX_HEIGHT = 176;

export type NoteCardProps = {
  note: NoteDto;
  readOnly?: boolean;
  onEdit?: (note: NoteDto) => void;
  onDelete?: (note: NoteDto) => void;
  onTogglePin?: (note: NoteDto) => void;
  pinPending?: boolean;
};

export function NoteCard({
  note,
  readOnly = false,
  onEdit,
  onDelete,
  onTogglePin,
  pinPending = false,
}: NoteCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [overflowing, setOverflowing] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);
  const accent = note.color?.trim() || null;
  const author = note.createdByName?.trim() || note.createdByEmail?.trim() || "";
  const timestamp = formatNoteTimestamp(note.updatedAt ?? note.createdAt);
  const hasBody = !isRichTextEmpty(note.contentHtml);

  // Only offer "Show more" when the rendered body actually exceeds the collapsed height.
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const measure = () =>
      setOverflowing(el.scrollHeight > COLLAPSED_MAX_HEIGHT + 4);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [note.contentHtml]);

  const collapsed = !expanded && overflowing;

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:shadow-md"
      aria-label={note.title?.trim() || "Note"}
      style={
        accent
          ? {
              // Soft full-card wash + a matching border so the accent is clearly visible.
              backgroundColor: `${accent}26`,
              borderColor: `${accent}cc`,
            }
          : undefined
      }
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-2"
        style={{ backgroundColor: accent ?? "transparent" }}
      />
      <div className="flex flex-1 flex-col gap-3 p-4 pl-5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {note.pinned ? (
              <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-700">
                <Pin className="size-3" aria-hidden />
                Pinned
              </span>
            ) : null}
            <h4 className="truncate text-sm font-semibold text-foreground">
              {note.title?.trim() || "Untitled note"}
            </h4>
          </div>
          {!readOnly ? (
            <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition group-hover:opacity-100">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-pressed={note.pinned}
                aria-label={note.pinned ? "Unpin note" : "Pin note"}
                title={note.pinned ? "Unpin" : "Pin"}
                disabled={pinPending}
                onClick={() => onTogglePin?.(note)}
              >
                {note.pinned ? (
                  <PinOff className="size-4" aria-hidden />
                ) : (
                  <Pin className="size-4" aria-hidden />
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label="Edit note"
                title="Edit"
                onClick={() => onEdit?.(note)}
              >
                <Pencil className="size-4" aria-hidden />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-destructive hover:text-destructive"
                aria-label="Delete note"
                title="Delete"
                onClick={() => onDelete?.(note)}
              >
                <Trash2 className="size-4" aria-hidden />
              </Button>
            </div>
          ) : null}
        </div>

        {hasBody ? (
          <div className="min-w-0">
            <div
              ref={bodyRef}
              className="relative overflow-hidden"
              style={collapsed ? { maxHeight: COLLAPSED_MAX_HEIGHT } : undefined}
            >
              <NoteRichTextContent html={note.contentHtml} />
              {collapsed ? (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-card to-transparent"
                  style={
                    accent
                      ? {
                          backgroundImage: `linear-gradient(to top, ${accent}26, transparent)`,
                        }
                      : undefined
                  }
                />
              ) : null}
            </div>
            {overflowing ? (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                className="mt-1.5 text-xs font-medium text-primary hover:underline"
              >
                {expanded ? "Show less" : "Show more"}
              </button>
            ) : null}
          </div>
        ) : (
          <p className="text-sm italic text-muted-foreground">No content.</p>
        )}

        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border/60 pt-2 text-[11px] text-muted-foreground">
          {author ? (
            <span className="inline-flex items-center gap-1">
              <UserIcon className="size-3" aria-hidden />
              {author}
            </span>
          ) : null}
          {timestamp ? <span>{timestamp}</span> : null}
        </div>
      </div>
    </article>
  );
}

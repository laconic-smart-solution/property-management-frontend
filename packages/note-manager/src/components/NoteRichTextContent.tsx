import { sanitizeRichTextHtml } from "@repo/ui";
import { useMemo } from "react";

/**
 * Read-only rich-text renderer for note bodies. Unlike `RichTextAnswerDisplay`'s
 * scaled workspace viewport (which assumes PDF canvas width and shrinks content),
 * notes are authored in the compact editor and render here at natural size.
 * The typography utilities mirror the editor's read view for visual parity.
 */
const NOTE_PROSE_CLASS = [
  "text-sm leading-relaxed text-foreground break-words",
  "[&_a]:text-primary [&_a]:underline",
  "[&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic [&_blockquote]:text-muted-foreground",
  "[&_h1]:mb-1 [&_h1]:mt-2 [&_h1]:text-lg [&_h1]:font-semibold",
  "[&_h2]:mb-1 [&_h2]:mt-2 [&_h2]:text-base [&_h2]:font-semibold",
  "[&_h3]:mb-1 [&_h3]:mt-2 [&_h3]:text-sm [&_h3]:font-semibold",
  "[&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-0.5",
  "[&_p]:my-1 first:[&_p]:mt-0 [&_mark]:rounded-[2px] [&_mark]:px-0.5",
  "[&_img]:my-1 [&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-md",
  "[&_hr]:my-3 [&_hr]:border-border",
].join(" ");

export function NoteRichTextContent({ html }: { html: string | null | undefined }) {
  const safe = useMemo(() => sanitizeRichTextHtml((html ?? "").trim()), [html]);
  return <div className={NOTE_PROSE_CLASS} dangerouslySetInnerHTML={{ __html: safe }} />;
}

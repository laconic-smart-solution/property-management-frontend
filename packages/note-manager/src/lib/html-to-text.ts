/**
 * Best-effort plain-text projection of rich-text HTML. Used for the `contentText`
 * field (search/preview) and to decide whether a note body is effectively empty.
 * Runs in the browser; falls back to a regex strip when `DOMParser` is unavailable.
 */
export function htmlToPlainText(html: string | null | undefined): string {
  const raw = (html ?? "").trim();
  if (!raw) return "";
  if (typeof DOMParser !== "undefined") {
    try {
      const doc = new DOMParser().parseFromString(raw, "text/html");
      return (doc.body.textContent ?? "").replace(/\s+/g, " ").trim();
    } catch {
      /* fall through to regex strip */
    }
  }
  return raw
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** True when rich-text HTML carries no text and no media (empty paragraphs only). */
export function isRichTextEmpty(html: string | null | undefined): boolean {
  const raw = (html ?? "").trim();
  if (!raw) return true;
  if (/<(img|video|iframe|hr)\b/i.test(raw)) return false;
  return htmlToPlainText(raw).length === 0;
}

import DOMPurify from "dompurify";

/** Normalize TipTap/HTML “empty doc” payloads to blank string so RHF and APIs stay stable. */
export function normalizeEmptyRichHtml(html: string): string {
  const t = (html ?? "").trim();
  if (!t) return "";
  if (/^<p\b[^>]*>(?:\s|<br\b[^>]*\/?\s*>)*<\/p>$/i.test(t)) {
    return "";
  }
  return html;
}

/**
 * Allows safe subset of HTML for rich-text answers (TipTap StarterKit output).
 * Call only in browser contexts; without `window`, returns an escaped plaintext fallback.
 */
export function sanitizeRichTextHtml(dirty: string): string {
  if (typeof window === "undefined") {
    return dirty.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }
  return DOMPurify.sanitize(dirty, {
    USE_PROFILES: { html: true },
    ADD_TAGS: ["mark", "img"],
    ADD_ATTR: [
      "data-color",
      "src",
      "alt",
      "width",
      "height",
      "class",
      "style",
      "loading",
      "data-align",
      "data-width",
      "data-layout-mode",
      "data-pos-x",
      "data-pos-y",
      "data-z-index",
      "data-layout-canvas-width",
      "data-block-align",
      "containerstyle",
      "wrapperstyle",
      // Contract mention tokens (resolved server-side at PDF time).
      "data-type",
      "data-mention-id",
      "data-mention-label",
      "data-mention-suggestion-char",
    ],
  });
}

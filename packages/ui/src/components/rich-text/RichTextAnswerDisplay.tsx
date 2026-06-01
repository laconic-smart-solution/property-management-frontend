import { cn } from "../../lib/utils";
import {
  normalizeRichTextLayoutHtml,
  WORKSPACE_LAYOUT_CANVAS_WIDTH,
} from "../../lib/rich-text-layout-html";
import { sanitizeRichTextHtml } from "../../lib/sanitize-rich-text-html";
import { RichTextAnswerScaledViewport } from "./RichTextAnswerScaledViewport";

export type RichTextAnswerDisplayProps = {
  content: string | null | undefined;
  /**
   * - `rich` — always parse as HTML after sanitizing (additional-form `textarea` fields).
   * - `plain` — never interpret tags.
   * - `auto` — treat as HTML when it looks like markup (fallback when field type unknown).
   */
  mode?: "rich" | "plain" | "auto";
  className?: string;
  /**
   * - `scaled` (default) — fit workspace layout into narrow panels (detail / form preview).
   * - `full` — render at saved canvas width (wide areas only).
   */
  layout?: "scaled" | "full";
};

function looksLikeHtmlFragment(s: string): boolean {
  return /<(?:p|div|span|br|ul|ol|li|h[1-6]|blockquote|strong|em|b|i|u|img|a\s)[\s/>]/i.test(
    s,
  );
}

/**
 * Shows stored additional-form textarea answers with formatting when content is HTML;
 * otherwise preserves plain text layout.
 */
export function RichTextAnswerDisplay({
  content,
  mode = "auto",
  className,
  layout = "scaled",
}: RichTextAnswerDisplayProps) {
  const raw = content ?? "";
  const t = raw.trim();
  if (!t) {
    return <span className={cn("text-muted-foreground", className)}>—</span>;
  }

  if (mode === "plain") {
    return (
      <p className={cn("whitespace-pre-wrap text-sm text-foreground", className)}>{t}</p>
    );
  }

  const htmlLike = looksLikeHtmlFragment(t);
  const treatAsHtml =
    (mode === "auto" && htmlLike) ||
    (mode === "rich" && htmlLike);

  if (!treatAsHtml) {
    return (
      <p className={cn("whitespace-pre-wrap text-sm text-foreground", className)}>{t}</p>
    );
  }

  const safe = normalizeRichTextLayoutHtml(sanitizeRichTextHtml(t), {
    canvasWidth: WORKSPACE_LAYOUT_CANVAS_WIDTH,
  });

  return (
    <RichTextAnswerScaledViewport
      html={safe}
      className={className}
      scaleToFit={layout === "scaled"}
    />
  );
}

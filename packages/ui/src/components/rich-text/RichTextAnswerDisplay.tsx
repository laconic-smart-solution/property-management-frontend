import { cn } from "../../lib/utils";
import { sanitizeRichTextHtml } from "../../lib/sanitize-rich-text-html";

export type RichTextAnswerDisplayProps = {
  content: string | null | undefined;
  /**
   * - `rich` — always parse as HTML after sanitizing (additional-form `textarea` fields).
   * - `plain` — never interpret tags.
   * - `auto` — treat as HTML when it looks like markup (fallback when field type unknown).
   */
  mode?: "rich" | "plain" | "auto";
  className?: string;
};

function looksLikeHtmlFragment(s: string): boolean {
  return /<(?:p|div|span|br|ul|ol|li|h[1-6]|blockquote|strong|em|b|i|u|a\s)[\s/>]/i.test(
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
  /** `rich` = field is a textarea/RTE; still show legacy non-HTML answers as plain text. */
  const treatAsHtml =
    (mode === "auto" && htmlLike) ||
    (mode === "rich" && htmlLike);

  if (!treatAsHtml) {
    return (
      <p className={cn("whitespace-pre-wrap text-sm text-foreground", className)}>{t}</p>
    );
  }

  const safe = sanitizeRichTextHtml(t);

  return (
    <div
      className={cn(
        "text-sm text-foreground [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic",
        "[&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold",
        "[&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-0.5",
        "[&_p]:my-1 [&_mark]:rounded-[2px] [&_mark]:px-0.5",
        className,
      )}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}

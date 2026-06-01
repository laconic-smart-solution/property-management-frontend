import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "../../lib/utils";
import {
  getLayoutCanvasWidthFromHtml,
  WORKSPACE_LAYOUT_CANVAS_WIDTH,
} from "../../lib/rich-text-layout-html";

export type RichTextAnswerScaledViewportProps = {
  html: string;
  className?: string;
  /** When false, render HTML as-is (e.g. full-width print preview). */
  scaleToFit?: boolean;
};

/**
 * Renders rich-text answers saved from the full workspace editor at a fixed canvas width,
 * scaling down to fit narrow contract detail / form preview panes without overflow.
 */
export function RichTextAnswerScaledViewport({
  html,
  className,
  scaleToFit = true,
}: RichTextAnswerScaledViewportProps) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState({ scale: 1, height: 0 });

  const canvasWidth = getLayoutCanvasWidthFromHtml(html) ?? WORKSPACE_LAYOUT_CANVAS_WIDTH;

  useLayoutEffect(() => {
    if (!scaleToFit) {
      setLayout({ scale: 1, height: 0 });
      return;
    }

    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const measure = () => {
      const available = outer.clientWidth;
      if (available <= 0) return;
      const scale = Math.min(1, available / canvasWidth);
      const naturalHeight = inner.scrollHeight;
      setLayout({
        scale,
        height: Math.ceil(naturalHeight * scale),
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(outer);
    return () => ro.disconnect();
  }, [html, canvasWidth, scaleToFit]);

  const innerClassName = cn(
    "text-sm text-foreground [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-border [&_blockquote]:pl-3 [&_blockquote]:italic",
    "[&_h1]:text-lg [&_h1]:font-semibold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold",
    "[&_ol]:my-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_li]:my-0.5",
    "[&_p]:my-1 [&_mark]:rounded-[2px] [&_mark]:px-0.5",
    "[&_.mention-chip]:inline-flex [&_.mention-chip]:items-center [&_.mention-chip]:rounded-full",
    "[&_.mention-chip]:border [&_.mention-chip]:border-primary/25 [&_.mention-chip]:bg-primary/10",
    "[&_.mention-chip]:px-1.5 [&_.mention-chip]:py-px [&_.mention-chip]:text-primary",
    "[&_.mention-chip]:text-[0.92em] [&_.mention-chip]:font-medium",
    "[&_img]:h-auto [&_img]:max-w-full [&_img]:rounded-md",
    "[&_img[style*='float:left']]:float-left [&_img[style*='float:left']]:mr-3",
    "[&_img[style*='float:right']]:float-right [&_img[style*='float:right']]:ml-3",
    "[&_img[data-align='center']]:mx-auto [&_img[data-align='center']]:block",
    "[&_img[data-layout-mode='wrap-left']]:float-left [&_img[data-layout-mode='wrap-left']]:mr-3",
    "[&_img[data-layout-mode='wrap-right']]:float-right [&_img[data-layout-mode='wrap-right']]:ml-3",
    "[&_img[data-block-align=right]]:mx-0 [&_img[data-block-align=right]]:ml-auto [&_img[data-block-align=right]]:mr-0 [&_img[data-block-align=right]]:block",
    "[&_img[data-block-align=center]]:mx-auto [&_img[data-block-align=center]]:block",
    "[&_.rt-rich-layout-root]:relative",
  );

  if (!scaleToFit) {
    return (
      <div
        className={cn("relative w-full overflow-visible", className)}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <div
      ref={outerRef}
      className={cn("relative w-full overflow-hidden", className)}
      style={{ height: layout.height > 0 ? layout.height : undefined }}
    >
      <div
        ref={innerRef}
        className={innerClassName}
        style={{
          width: canvasWidth,
          transform: `scale(${layout.scale})`,
          transformOrigin: "top left",
        }}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

/**
 * Applies contract image layout from data-* / wrapperstyle attrs as inline CSS for display & PDF.
 * TipTap stores layout on <img>; the resize extension sanitizer strips position from wrapperstyle on load.
 */

/** Default logical canvas width for workspace layout → PDF scaling (match wide workspace editor). */
export const WORKSPACE_LAYOUT_CANVAS_WIDTH = 1152;

export type NormalizeRichTextLayoutOptions = {
  /** Editor content width when answers were saved (defaults to {@link WORKSPACE_LAYOUT_CANVAS_WIDTH}). */
  canvasWidth?: number;
};

export function getLayoutCanvasWidthFromHtml(html: string): number | null {
  const m = html.match(/data-layout-canvas-width=["'](\d+)["']/i);
  if (!m) return null;
  const n = Number.parseInt(m[1], 10);
  return Number.isNaN(n) || n < 1 ? null : n;
}

export type ParsedLayoutMode =
  | "block"
  | "wrap-left"
  | "wrap-right"
  | "center"
  | "front"
  | "behind";

function parseLayoutMode(raw: string | null | undefined): ParsedLayoutMode {
  const v = (raw ?? "").trim().toLowerCase();
  switch (v) {
    case "wrap-left":
    case "wrap-right":
    case "center":
    case "front":
    case "behind":
      return v;
    default:
      return "block";
  }
}

function parsePxFromStyle(style: string, prop: string): number | null {
  const re = new RegExp(`${prop}\\s*:\\s*([0-9]+(?:\\.[0-9]+)?)px`, "i");
  const m = style.match(re);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isNaN(n) ? null : Math.round(n);
}

function parseIntAttr(raw: string | null, fallback: number): number {
  if (raw == null || raw.trim() === "") return fallback;
  const n = Number.parseInt(raw, 10);
  return Number.isNaN(n) ? fallback : n;
}

function inferMode(img: HTMLImageElement): ParsedLayoutMode {
  const explicit = parseLayoutMode(img.getAttribute("data-layout-mode"));
  if (explicit !== "block") return explicit;

  const wrapper = (
    img.getAttribute("wrapperstyle") ??
    img.getAttribute("wrapperStyle") ??
    ""
  ).toLowerCase();
  if (wrapper.includes("position:absolute") || wrapper.includes("position: absolute")) {
    return "front";
  }
  if (wrapper.includes("float:left") || wrapper.includes("float: left")) return "wrap-left";
  if (wrapper.includes("float:right") || wrapper.includes("float: right")) return "wrap-right";
  return "block";
}

function mergeStyle(existing: string, extra: string): string {
  const base = (existing ?? "").trim().replace(/;+\s*$/, "");
  const add = extra.trim().replace(/^;+/, "");
  if (!base) return add.endsWith(";") ? add : `${add};`;
  if (!add) return base.endsWith(";") ? base : `${base};`;
  return `${base}; ${add.endsWith(";") ? add : `${add};`}`;
}

function estimateImageHeight(img: HTMLImageElement): number {
  const hAttr = img.getAttribute("height");
  if (hAttr && /^\d+$/.test(hAttr)) return Number(hAttr);
  const wAttr = img.getAttribute("width");
  const w = wAttr && /^\d+$/.test(wAttr) ? Number(wAttr) : 320;
  return Math.round(w * 0.65);
}

function flattenImageLayoutAttrsOnImg(img: HTMLImageElement): void {
  const wrapper =
    img.getAttribute("wrapperstyle") ?? img.getAttribute("wrapperStyle") ?? "";
  const container =
    img.getAttribute("containerstyle") ?? img.getAttribute("containerStyle") ?? "";
  let merged = img.style.cssText;
  if (wrapper.trim()) merged = mergeStyle(merged, wrapper);
  if (container.trim()) merged = mergeStyle(merged, container);
  const wAttr = img.getAttribute("width")?.trim() ?? "";
  if (/^\d+$/.test(wAttr) && !/\bwidth\s*:/i.test(merged)) {
    merged = mergeStyle(merged, `width: ${wAttr}px;`);
  }
  if (merged.trim()) {
    img.style.cssText = merged;
  }
  img.removeAttribute("wrapperstyle");
  img.removeAttribute("wrapperStyle");
  img.removeAttribute("containerstyle");
  img.removeAttribute("containerStyle");
}

function applyLayoutToImage(img: HTMLImageElement): number {
  const mode = inferMode(img);
  const wrapper = (
    img.getAttribute("wrapperstyle") ??
    img.getAttribute("wrapperStyle") ??
    ""
  ).toLowerCase();

  let maxBottom = 0;

  switch (mode) {
    case "wrap-left":
      img.setAttribute("data-layout-mode", "wrap-left");
      img.style.cssText = mergeStyle(img.style.cssText, "float: left; margin: 0 12px 8px 0; clear: none;");
      break;
    case "wrap-right":
      img.setAttribute("data-layout-mode", "wrap-right");
      img.style.cssText = mergeStyle(img.style.cssText, "float: right; margin: 0 0 8px 12px; clear: none;");
      break;
    case "center":
      img.setAttribute("data-layout-mode", "center");
      img.style.cssText = mergeStyle(
        img.style.cssText,
        "display: block; margin-left: auto; margin-right: auto; clear: both;",
      );
      break;
    case "front":
    case "behind": {
      const x =
        parseIntAttr(img.getAttribute("data-pos-x"), 24) ||
        parsePxFromStyle(wrapper, "left") ||
        24;
      const y =
        parseIntAttr(img.getAttribute("data-pos-y"), 24) ||
        parsePxFromStyle(wrapper, "top") ||
        24;
      const z = parseIntAttr(img.getAttribute("data-z-index"), mode === "behind" ? 0 : 2);
      img.setAttribute("data-layout-mode", mode);
      img.setAttribute("data-pos-x", String(x));
      img.setAttribute("data-pos-y", String(y));
      img.style.cssText = mergeStyle(
        img.style.cssText,
        `position: absolute; left: ${x}px; top: ${y}px; z-index: ${z}; margin: 0; max-width: 100%; height: auto;`,
      );
      if (mode === "behind") {
        img.style.opacity = "0.92";
      }
      maxBottom = y + estimateImageHeight(img);
      break;
    }
    default:
      break;
  }

  return maxBottom;
}

/**
 * Converts stored TipTap HTML into display/PDF-friendly markup with inline layout CSS.
 */
export function normalizeRichTextLayoutHtml(
  html: string,
  options: NormalizeRichTextLayoutOptions = {},
): string {
  const raw = (html ?? "").trim();
  if (!raw || typeof document === "undefined") {
    return html;
  }

  const canvasWidth = options.canvasWidth ?? WORKSPACE_LAYOUT_CANVAS_WIDTH;

  const doc = new DOMParser().parseFromString(`<div id="rt-root">${raw}</div>`, "text/html");
  const root = doc.getElementById("rt-root");
  if (!root) return html;

  let maxBottom = 0;
  root.querySelectorAll("img").forEach((node) => {
    if (!(node instanceof HTMLImageElement)) return;
    maxBottom = Math.max(maxBottom, applyLayoutToImage(node));
  });
  root.querySelectorAll("img").forEach((node) => {
    if (!(node instanceof HTMLImageElement)) return;
    flattenImageLayoutAttrsOnImg(node);
  });

  if (maxBottom > 0) {
    const minH = `${maxBottom + 32}px`;
    const existing = root.getAttribute("style") ?? "";
    root.setAttribute(
      "style",
      mergeStyle(existing, `position: relative; min-height: ${minH}; overflow: visible;`),
    );
    root.classList.add("rt-rich-layout-root");
    root.setAttribute("data-layout-canvas-width", String(canvasWidth));
  }

  return root.innerHTML;
}

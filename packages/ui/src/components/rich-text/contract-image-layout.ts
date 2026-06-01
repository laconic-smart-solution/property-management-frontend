export type ContractImageLayoutMode =
  | "block"
  | "wrap-left"
  | "wrap-right"
  | "center"
  | "front"
  | "behind";

/** Horizontal alignment for {@link ContractImageLayoutMode} `"block"` (in-flow / “In line”). Block images sit outside paragraphs, so paragraph `text-align` does not move them. */
export type ContractImageBlockAlign = "left" | "center" | "right";

export type ContractImageLayoutAttrs = {
  layoutMode?: ContractImageLayoutMode | string | null;
  blockAlign?: ContractImageBlockAlign | string | null;
  posX?: number | null;
  posY?: number | null;
  zIndex?: number | null;
  width?: number | string | null;
  containerStyle?: string | null;
  wrapperStyle?: string | null;
};

export function parseLayoutMode(raw: unknown): ContractImageLayoutMode {
  const v = typeof raw === "string" ? raw.trim() : "";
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

export function parseBlockAlign(raw: unknown): ContractImageBlockAlign {
  const v = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (v === "center" || v === "right") return v;
  return "left";
}

export function isFloatingLayout(mode: ContractImageLayoutMode): boolean {
  return mode === "front" || mode === "behind";
}

/** Screen position of the image node view relative to the editor content box. */
export function getImageEditorOffset(
  editorDom: HTMLElement,
  nodeDom: HTMLElement,
): { posX: number; posY: number } {
  const editorRect = editorDom.getBoundingClientRect();
  const nodeRect = nodeDom.getBoundingClientRect();
  return {
    posX: Math.round(nodeRect.left - editorRect.left + editorDom.scrollLeft),
    posY: Math.round(nodeRect.top - editorRect.top + editorDom.scrollTop),
  };
}

/** Pointer position inside the editor content box (for free drag). */
export function pointerToEditorPosition(
  editorDom: HTMLElement,
  clientX: number,
  clientY: number,
  grabOffsetX: number,
  grabOffsetY: number,
): { posX: number; posY: number } {
  const editorRect = editorDom.getBoundingClientRect();
  return {
    posX: Math.round(clientX - editorRect.left - grabOffsetX + editorDom.scrollLeft),
    posY: Math.round(clientY - editorRect.top - grabOffsetY + editorDom.scrollTop),
  };
}

export function computeImageLayoutStyles(attrs: ContractImageLayoutAttrs): {
  containerStyle: string;
  wrapperStyle: string;
} {
  const mode = parseLayoutMode(attrs.layoutMode);
  const widthPx =
    typeof attrs.width === "number"
      ? attrs.width
      : typeof attrs.width === "string" && /^\d+$/.test(attrs.width)
        ? Number(attrs.width)
        : null;

  const widthRule = widthPx ? `width: ${widthPx}px;` : "";
  const z = typeof attrs.zIndex === "number" && !Number.isNaN(attrs.zIndex) ? attrs.zIndex : 1;
  const x = typeof attrs.posX === "number" && !Number.isNaN(attrs.posX) ? attrs.posX : 24;
  const y = typeof attrs.posY === "number" && !Number.isNaN(attrs.posY) ? attrs.posY : 24;

  switch (mode) {
    case "wrap-left":
      return {
        wrapperStyle: "display: block; float: left; margin: 0 12px 8px 0; clear: none;",
        containerStyle: `position: relative; display: inline-block; ${widthRule}`,
      };
    case "wrap-right":
      return {
        wrapperStyle: "display: block; float: right; margin: 0 0 8px 12px; clear: none;",
        containerStyle: `position: relative; display: inline-block; ${widthRule}`,
      };
    case "center":
      return {
        wrapperStyle: "display: block; margin: 8px auto; clear: both;",
        containerStyle: `position: relative; display: block; margin: 0 auto; ${widthRule}`,
      };
    case "front":
      return {
        wrapperStyle: `position: absolute; left: ${x}px; top: ${y}px; z-index: ${z}; margin: 0;`,
        containerStyle: `position: relative; display: inline-block; ${widthRule}`,
      };
    case "behind":
      return {
        wrapperStyle: `position: absolute; left: ${x}px; top: ${y}px; z-index: ${z}; margin: 0;`,
        containerStyle: `position: relative; display: inline-block; opacity: 0.92; ${widthRule}`,
      };
    default: {
      const horizontal = parseBlockAlign(attrs.blockAlign);
      const baseWrapper = "display: block; margin: 8px 0; clear: both;";
      const baseInner = `position: relative; display: block; ${widthRule}`;
      if (horizontal === "center") {
        return {
          wrapperStyle: baseWrapper,
          containerStyle: `${baseInner} margin: 8px auto;`,
        };
      }
      if (horizontal === "right") {
        return {
          wrapperStyle: baseWrapper,
          containerStyle: `${baseInner} margin: 8px 0 8px auto;`,
        };
      }
      return {
        wrapperStyle: baseWrapper,
        containerStyle: `${baseInner} margin: 8px 0;`,
      };
    }
  }
}

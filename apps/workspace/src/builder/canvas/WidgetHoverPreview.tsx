import type { CSSProperties } from "react";
import { createPortal } from "react-dom";
import { defaultSizeForItem } from "../catalog/card-variants";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";
import WidgetRenderer from "../widgets/WidgetRenderer";

// Roughly maps a widget's default grid shape (w/h in grid units, see
// card-variants.ts) to a comfortable flyout preview size — not tied to the
// canvas's actual column math, just enough to hint at relative proportions
// (a "small" stat tile previews smaller than a "full" chart panel).
const PREVIEW_UNIT_PX = 55;
const PREVIEW_MIN_WIDTH = 200;
const PREVIEW_MAX_WIDTH = 340;
const PREVIEW_MIN_HEIGHT = 130;

export default function WidgetHoverPreview({ itemType, style }: { itemType: string; style?: CSSProperties }) {
  const catalogItem = ITEM_BY_TYPE[itemType];
  if (!catalogItem) return null;

  const size = defaultSizeForItem(catalogItem);
  const width = Math.min(PREVIEW_MAX_WIDTH, Math.max(PREVIEW_MIN_WIDTH, size.w * PREVIEW_UNIT_PX));
  const height = Math.max(PREVIEW_MIN_HEIGHT, size.h * PREVIEW_UNIT_PX);

  // Portaled straight to <body> — react-grid-layout positions its items with
  // CSS transforms, which establish a new stacking context, so a plain
  // position:fixed child further up the tree can still end up rendered
  // behind the canvas despite a high z-index. A portal sidesteps ancestor
  // stacking contexts entirely.
  return createPortal(
    <div
      className="pointer-events-none fixed overflow-hidden rounded-[10px] border border-border bg-card p-2.5 shadow-2xl"
      style={{ width, height, zIndex: 9999, ...style }}
    >
      <WidgetRenderer itemType={itemType} />
    </div>,
    document.body,
  );
}

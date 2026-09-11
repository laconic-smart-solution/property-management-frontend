import { useEffect, useMemo, useRef, useState } from "react";
import GridLayout from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import WidgetRenderer from "../widgets/WidgetRenderer";
import WidgetChrome from "./WidgetChrome";
import { defaultSizeForItem, variantsForWidget } from "../catalog/card-variants";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";

// Fixed column count, not a fixed pixel width — the admin shell's sidebar is
// hidden on this route (see AdminLayout), so there's no more competing
// resize to defend against; the canvas should now fill whatever width is
// actually available instead of sitting at a hardcoded size with dead space
// beside it. `cols` still never changes with viewport width the way
// react-grid-layout's Responsive/WidthProvider combo would (that's what
// caused the earlier 12-cols/8-cols reflow bug) — only the pixel size of
// each column breathes with the container.
const CANVAS_COLS = 12;
const GRID_MARGIN = 10; // gap between cells, both axes — react-grid-layout's `margin`
const ROW_HEIGHT = 60;
const CANVAS_MIN_WIDTH = 480; // fallback before the first real measurement

/** Live width of `ref`'s element, via ResizeObserver. */
function useMeasuredWidth(fallback) {
  const ref = useRef(null);
  const [width, setWidth] = useState(fallback);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

export default function DashboardCanvas({
  widgets, // [{ id, itemType, variant }]
  layout, // react-grid-layout layout array, aligned by id
  onLayoutChange,
  onDropNewItem, // (itemType, position) => void
  onRemoveWidget,
  onSetVariant, // (id, variant, cols) => void
  editMode, // true for admin building, false for the actual role viewing
  draggingItemType, // catalog type currently being dragged from the palette, or null
}) {
  const [scrollRef, measuredWidth] = useMeasuredWidth(CANVAS_MIN_WIDTH);
  const canvasWidth = Math.max(measuredWidth, CANVAS_MIN_WIDTH);

  // The guide lines are computed from the exact same width/cols/margin the
  // real grid uses (react-grid-layout's own column-width formula), so they
  // always line up with where widgets actually snap — recomputed whenever
  // the measured width changes.
  const gridGuideStyle = useMemo(() => {
    const colWidth = (canvasWidth - GRID_MARGIN * (CANVAS_COLS - 1) - GRID_MARGIN * 2) / CANVAS_COLS;
    const colPitch = colWidth + GRID_MARGIN;
    const rowPitch = ROW_HEIGHT + GRID_MARGIN;
    return {
      backgroundPosition: `${GRID_MARGIN}px ${GRID_MARGIN}px`,
      backgroundImage: [
        `repeating-linear-gradient(to right, transparent 0, transparent ${colWidth}px, #e7e5e4 ${colWidth}px, #e7e5e4 ${colPitch}px)`,
        `repeating-linear-gradient(to bottom, transparent 0, transparent ${ROW_HEIGHT}px, #e7e5e4 ${ROW_HEIGHT}px, #e7e5e4 ${rowPitch}px)`,
      ].join(", "),
    };
  }, [canvasWidth]);

  return (
    <div className="dashboard-canvas-scroll" ref={scrollRef}>
      <GridLayout
        className="dashboard-canvas"
        style={gridGuideStyle}
        layout={layout}
        cols={CANVAS_COLS}
        width={canvasWidth}
        rowHeight={ROW_HEIGHT}
        margin={[GRID_MARGIN, GRID_MARGIN]}
        // No dedicated drag handle anymore (no header bar) — the whole card
        // is the drag target so the widget's real content shows unobscured.
        isDraggable={editMode}
        isResizable={false}
        isDroppable={editMode}
        droppingItem={{ i: "__dropping__", w: 1, h: 1 }}
        onDropDragOver={() => {
          // Size the ghost placeholder to the dragged item's own default
          // variant — width AND height, so it previews at the same shape
          // it actually drops at.
          const draggingItem = ITEM_BY_TYPE[draggingItemType];
          if (!draggingItem) return undefined;
          return defaultSizeForItem(draggingItem);
        }}
        onDrop={(newLayout, item, e) => {
          const itemType = e.dataTransfer.getData("text/item-type");
          if (itemType) onDropNewItem(itemType, item);
        }}
        onLayoutChange={(current) => onLayoutChange(current)}
      >
        {widgets.map((w) => {
          const catalogItem = ITEM_BY_TYPE[w.itemType];
          const { variants: availableVariants } = variantsForWidget(catalogItem?.widget);
          return (
            // Just the stored layout entry — no height override here. An
            // earlier version force-set `h` to a global constant on every
            // render, which silently discarded whatever height setVariant
            // had just written, so resizing a widget only ever visibly
            // changed its width.
            <div key={w.id} data-grid={layout.find((l) => l.i === w.id)}>
              <WidgetChrome
                label={catalogItem?.label ?? w.itemType}
                onRemove={() => onRemoveWidget(w.id)}
                showControls={editMode}
                variant={w.variant}
                availableVariants={availableVariants}
                onSetVariant={(variant) => onSetVariant(w.id, variant, CANVAS_COLS)}
              >
                <WidgetRenderer itemType={w.itemType} />
              </WidgetChrome>
            </div>
          );
        })}
      </GridLayout>
    </div>
  );
}

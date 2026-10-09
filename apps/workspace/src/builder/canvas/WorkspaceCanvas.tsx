import { useEffect, useRef, useState } from "react";
import { LayoutGrid } from "lucide-react";
import GridLayout, { type Layout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import WidgetRenderer from "../widgets/WidgetRenderer";
import WidgetChrome from "./WidgetChrome";
import { defaultSizeForItem, hasBareChrome, variantsForWidget, type CardVariantKey } from "../catalog/card-variants";
import { ITEM_BY_TYPE } from "../catalog/itemCatalog";
import type { PlacedWidget } from "../state/useWorkspaceLayout";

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
function useMeasuredWidth(fallback: number): [React.RefObject<HTMLDivElement | null>, number] {
  const ref = useRef<HTMLDivElement>(null);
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

export default function WorkspaceCanvas({
  widgets,
  layout,
  onLayoutChange,
  onDropNewItem,
  onRemoveWidget,
  onSetVariant,
  editMode,
  draggingItemType,
}: {
  widgets: PlacedWidget[];
  layout: Layout[];
  onLayoutChange: (layout: Layout[]) => void;
  onDropNewItem: (itemType: string, position: Layout) => void;
  onRemoveWidget: (id: string) => void;
  onSetVariant: (id: string, variant: CardVariantKey, cols: number) => void;
  editMode: boolean; // true for admin building, false for the actual role viewing
  draggingItemType: string | null; // catalog type currently being dragged from the palette, or null
}) {
  const [scrollRef, measuredWidth] = useMeasuredWidth(CANVAS_MIN_WIDTH);
  const canvasWidth = Math.max(measuredWidth, CANVAS_MIN_WIDTH);

  return (
    <div className="relative min-h-120 flex-1 overflow-x-auto" ref={scrollRef}>
      {widgets.length === 0 ? (
        <div className="pointer-events-none absolute inset-0 z-1 flex flex-col items-center justify-center gap-2 text-center">
          <LayoutGrid className="size-8 text-muted-foreground/40" aria-hidden />
          <p className="text-sm font-medium text-muted-foreground">No widgets yet</p>
          {editMode ? (
            <p className="max-w-64 text-xs text-muted-foreground/70">Drag an item from the left panel to add it here.</p>
          ) : null}
        </div>
      ) : null}
      <GridLayout
        className="min-h-120 rounded-xl border border-dashed border-border bg-white"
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
          const draggingItem = draggingItemType ? ITEM_BY_TYPE[draggingItemType] : undefined;
          if (!draggingItem) return undefined;
          return defaultSizeForItem(draggingItem);
        }}
        onDrop={(_newLayout: unknown, item: unknown, e: unknown) => {
          const itemType = (e as DragEvent).dataTransfer?.getData("text/item-type");
          if (itemType) onDropNewItem(itemType, item as any);
        }}
        onLayoutChange={(current: any) => onLayoutChange(current)}
      >
        {widgets.map((w) => {
          const catalogItem = ITEM_BY_TYPE[w.itemType];
          const { variants: availableVariants } = variantsForWidget(catalogItem?.widget);
          const gridItem = layout.find((l) => l.i === w.id);
          return (
            // Just the stored layout entry — no height override here. An
            // earlier version force-set `h` to a global constant on every
            // render, which silently discarded whatever height setVariant
            // had just written, so resizing a widget only ever visibly
            // changed its width.
            <div key={w.id} data-grid={gridItem}>
              <WidgetChrome
                label={catalogItem?.label ?? w.itemType}
                onRemove={() => onRemoveWidget(w.id)}
                showControls={editMode}
                variant={w.variant}
                availableVariants={availableVariants}
                onSetVariant={(variant) => onSetVariant(w.id, variant, CANVAS_COLS)}
                bare={hasBareChrome(catalogItem?.widget)}
              >
                <WidgetRenderer itemType={w.itemType} variant={w.variant} />
              </WidgetChrome>
            </div>
          );
        })}
      </GridLayout>
    </div>
  );
}

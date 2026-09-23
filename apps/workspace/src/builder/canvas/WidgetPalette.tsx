import { useState } from "react";
import { ITEM_CATALOG } from "../catalog/itemCatalog";
import WidgetHoverPreview from "./WidgetHoverPreview";

type HoverState = { type: string; top: number; left: number };

export default function WidgetPalette({ onItemDragStart }: { onItemDragStart: (itemType: string) => void }) {
  const [hover, setHover] = useState<HoverState | null>(null);

  return (
    <div className="sticky top-4 max-h-[calc(100vh-220px)] w-60 shrink-0 self-start overflow-y-auto rounded-xl border border-border bg-muted p-3">
      {Object.entries(ITEM_CATALOG).map(([domainKey, domain]) => (
        <div key={domainKey} className="mb-4">
          <div className="mb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{domain.label}</div>
          {domain.items.map((item) => (
            <div
              key={item.type}
              className="mb-1.5 cursor-grab rounded-lg border border-border bg-card px-2.5 py-2 text-[13px] text-foreground select-none hover:border-ring hover:bg-accent active:cursor-grabbing"
              draggable
              unselectable="on"
              onDragStart={(e) => {
                e.dataTransfer.setData("text/item-type", item.type);
                // dataTransfer.getData() only works in the `drop` handler
                // (HTML5 DnD security restriction) — the canvas needs the
                // item type during `dragover` too, to size the ghost
                // placeholder, so it's also tracked as plain state.
                onItemDragStart(item.type);
                setHover(null);
              }}
              onMouseEnter={(e) => {
                // Fixed positioning (not relative to this scrollable list)
                // so the flyout escapes the palette's own overflow-y clip —
                // an ancestor with overflow-y:auto and default overflow-x
                // treats overflow-x as auto too, per spec, which would
                // otherwise crop anything positioned outside its bounds.
                const rect = e.currentTarget.getBoundingClientRect();
                // Clamp so a tall preview (e.g. a "full" chart panel) for an
                // item near the bottom of the list doesn't run off-screen.
                const top = Math.min(rect.top, window.innerHeight - 340);
                setHover({ type: item.type, top: Math.max(8, top), left: rect.right });
              }}
              onMouseLeave={() => setHover(null)}
            >
              {item.label}
            </div>
          ))}
        </div>
      ))}
      {hover ? (
        <WidgetHoverPreview itemType={hover.type} style={{ top: hover.top, left: hover.left + 8 }} />
      ) : null}
    </div>
  );
}

import { ITEM_CATALOG } from "../catalog/itemCatalog";

export default function WidgetPalette({ onItemDragStart }) {
  return (
    <div className="widget-palette">
      {Object.entries(ITEM_CATALOG).map(([domainKey, domain]) => (
        <div key={domainKey} className="palette-domain">
          <div className="palette-domain-label">{domain.label}</div>
          {domain.items.map((item) => (
            <div
              key={item.type}
              className="palette-item"
              draggable
              unselectable="on"
              onDragStart={(e) => {
                e.dataTransfer.setData("text/item-type", item.type);
                // dataTransfer.getData() only works in the `drop` handler
                // (HTML5 DnD security restriction) — the canvas needs the
                // item type during `dragover` too, to size the ghost
                // placeholder, so it's also tracked as plain state.
                onItemDragStart?.(item.type);
              }}
            >
              {item.label}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import {
  STATUS_COLORS,
  floorTypeFilters,
  unitTypeStyle,
} from "../constants";

export function FloorPlanLegend({ layout }: { layout: LayoutJSON }) {
  const types = floorTypeFilters(layout).filter((t) => t.value !== "ALL");
  const blockByType = new Map(
    layout.blocks
      .filter((b) => b.unit_data != null)
      .map((b) => [b.unit_data!.unitTypeId != null ? `id:${b.unit_data!.unitTypeId}` : `legacy:${b.unit_data!.type ?? ""}`, b]),
  );

  return (
    <div className="flex flex-col gap-3 border-t border-border bg-muted/20 px-3 py-3 text-[10px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-medium text-foreground">Unit types</span>
        {types.map((t) => {
          const block = blockByType.get(t.value);
          const colors = unitTypeStyle(block?.unit_data);
          return (
          <span key={t.value} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-sm border"
              style={{
                backgroundColor: colors.fill,
                borderColor: colors.stroke,
              }}
              aria-hidden
            />
            {t.label}
          </span>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:ml-auto">
        <span className="font-medium text-foreground">Status</span>
        {(["available", "limited", "booked"] as const).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2 rounded-full"
              style={{ backgroundColor: STATUS_COLORS[k].dot }}
              aria-hidden
            />
            {STATUS_COLORS[k].label}
          </span>
        ))}
      </div>
    </div>
  );
}

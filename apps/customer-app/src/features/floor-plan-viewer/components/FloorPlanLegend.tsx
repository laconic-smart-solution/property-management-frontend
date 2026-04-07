import type { UnitType } from "@property-management/features/floor-plan/floor-plan.types";
import { STATUS_COLORS, TYPE_FILTER_ORDER, UNIT_TYPE_COLORS, typeLabel } from "../constants";

export function FloorPlanLegend() {
  const types = TYPE_FILTER_ORDER.filter((t): t is UnitType => t !== "ALL");

  return (
    <div className="flex flex-col gap-3 border-t border-border bg-muted/20 px-3 py-3 text-[10px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-medium text-foreground">Unit types</span>
        {types.map((t) => (
          <span key={t} className="inline-flex items-center gap-1.5">
            <span
              className="inline-block size-2.5 rounded-sm border"
              style={{
                backgroundColor: UNIT_TYPE_COLORS[t].fill,
                borderColor: UNIT_TYPE_COLORS[t].stroke,
              }}
              aria-hidden
            />
            {typeLabel(t)}
          </span>
        ))}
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

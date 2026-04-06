import { UNIT_TYPE_COLORS } from "../../floor-plan.constants";

export function FloorPlanTypeLegend() {
  return (
    <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] text-stone-500">
      <span className="font-medium text-stone-400">Types:</span>
      {Object.entries(UNIT_TYPE_COLORS).map(([type, colors]) => (
        <span key={type} className="flex items-center gap-1.5">
          <span
            className="inline-block size-2.5 rounded-sm"
            style={{ backgroundColor: colors.stroke }}
          />
          {type.replaceAll("_", " ").toLowerCase()}
        </span>
      ))}
    </div>
  );
}

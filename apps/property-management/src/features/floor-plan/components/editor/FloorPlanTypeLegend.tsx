import { UNIT_TYPE_COLORS } from "../../floor-plan.constants";
import type { BlockData } from "../../floor-plan.types";

type Props = {
  blocks: BlockData[];
};

export function FloorPlanTypeLegend({ blocks }: Props) {
  const unique = new Map<string, { label: string; stroke: string }>();
  for (const b of blocks) {
    const ud = b.unit_data;
    if (!ud) continue;
    const label =
      ud.unitTypeName?.trim() ||
      (ud.type ? ud.type.replaceAll("_", " ") : null);
    const stroke =
      ud.unitTypeColor ??
      (ud.type && UNIT_TYPE_COLORS[ud.type] ? UNIT_TYPE_COLORS[ud.type].stroke : null);
    if (!label || !stroke) continue;
    unique.set(`${label}-${stroke}`, { label, stroke });
  }

  if (unique.size === 0) {
    return (
      <p className="px-1 text-[11px] text-stone-500">
        Assign a unit type on each block to see colors in the legend.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3 px-1 text-[11px] text-stone-500">
      <span className="font-medium text-stone-400">On this floor:</span>
      {[...unique.values()].map((u) => (
        <span key={`${u.label}-${u.stroke}`} className="flex items-center gap-1.5">
          <span
            className="inline-block size-2.5 rounded-sm"
            style={{ backgroundColor: u.stroke }}
          />
          {u.label.toLowerCase()}
        </span>
      ))}
    </div>
  );
}

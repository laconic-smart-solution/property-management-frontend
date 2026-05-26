import { memo, useCallback, useId, useMemo } from "react";
import type { BlockData, LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import { cn } from "@repo/ui";
import type { AvailabilityUnitDto } from "@analytics-reporting/shared/types/prty-availability-api.types";
import { AVAILABILITY_PLAN_STYLES } from "./availability-plan-styles";
import {
  clusterBlocksByUnit,
  clusterUnitId,
  isStructuralBlock,
} from "./lib/group-units";
import { resolveUnitFromClusterKey } from "./lib/unit-lookup";

const PIXELS_PER_METER = 30;

type Props = {
  layout: LayoutJSON;
  unitLookup: Map<string, AvailabilityUnitDto>;
  selectedUnitId: number | null;
  onSelectUnitId: (unitId: number | null) => void;
  onBackgroundClick: () => void;
};

const UnitCluster = memo(function UnitCluster({
  blocks,
  ppm,
  hatchId,
  unit,
  selectedUnitId,
  clusterKey,
  onSelect,
}: {
  blocks: BlockData[];
  ppm: number;
  hatchId: string;
  unit: AvailabilityUnitDto | undefined;
  selectedUnitId: number | null;
  clusterKey: string | null;
  onSelect: (unitId: number | null) => void;
}) {
  const ud = blocks[0]?.unit_data;
  const state = unit?.availabilityState ?? "AVAILABLE";
  const sc = AVAILABILITY_PLAN_STYLES[state] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE;
  const isSelected = unit != null && selectedUnitId === unit.unitId;
  const hasUnit = Boolean(ud && unit);
  const bookedOrBlocked = state === "BOOKED" || state === "OCCUPIED";

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!hasUnit || !unit) return;
      onSelect(isSelected ? null : unit.unitId);
    },
    [hasUnit, isSelected, onSelect, unit],
  );

  const handleKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      handleClick(e as unknown as React.MouseEvent);
    },
    [handleClick],
  );

  const primary = blocks[0];
  const minH = Math.min(...blocks.map((b) => b.length_m * ppm));
  const label = ud?.name ?? unit?.name ?? "Room";
  const code = ud?.code ?? unit?.code ?? "";

  return (
    <g
      className={cn(
        "unit-block transition-opacity duration-150",
        hasUnit && "cursor-pointer hover:opacity-90",
      )}
      role={hasUnit ? "button" : undefined}
      tabIndex={hasUnit ? 0 : undefined}
      aria-label={
        hasUnit
          ? `${code || label}, ${sc.label}${unit?.bookings.length ? `, ${unit.bookings.length} booking(s)` : ""}`
          : "Non-room area"
      }
      onClick={handleClick}
      onKeyDown={handleKey}
    >
      {blocks.map((b, idx) => {
        const x = b.pos_x * ppm;
        const y = b.pos_y * ppm;
        const w = b.width_m * ppm;
        const h = b.length_m * ppm;
        const stroke = isSelected ? "#E7AE59" : sc.stroke;
        const sw = isSelected ? 2.5 : 1;
        return (
          <g key={`${b.block_id}-${idx}`}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={6}
              fill={hasUnit ? sc.fill : "#f5f5f4"}
              stroke={hasUnit ? stroke : "#d6d3d1"}
              strokeWidth={sw}
            />
            {bookedOrBlocked && hasUnit ? (
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={6}
                fill={`url(#${hatchId})`}
                opacity={0.28}
                pointerEvents="none"
              />
            ) : null}
            {idx === 0 && ud && hasUnit ? (
              <>
                <text
                  x={x + 8}
                  y={y + 16}
                  fontSize={11}
                  fontWeight={600}
                  fill={sc.text}
                  pointerEvents="none"
                >
                  {code || `#${unit?.unitId}`}
                </text>
                <text
                  x={x + 8}
                  y={y + 30}
                  fontSize={9}
                  fill={sc.text}
                  opacity={0.85}
                  pointerEvents="none"
                >
                  {(label.length > 16 ? `${label.slice(0, 16)}…` : label) || "Room"}
                </text>
                {minH > 48 ? (
                  <text
                    x={x + 8}
                    y={y + h - 10}
                    fontSize={9}
                    fill={sc.text}
                    opacity={0.65}
                    pointerEvents="none"
                  >
                    {sc.label}
                  </text>
                ) : null}
                <circle
                  cx={x + w - 10}
                  cy={y + 10}
                  r={4}
                  fill={sc.dot}
                  pointerEvents="none"
                />
              </>
            ) : null}
            {idx === 0 && isStructuralBlock(primary) ? (
              <text x={x + 8} y={y + 16} fontSize={10} fill="#78716c" pointerEvents="none">
                Corridor
              </text>
            ) : null}
          </g>
        );
      })}
      {!unit && clusterKey && ud ? (
        <title>Unmapped on this date — {ud.code}</title>
      ) : null}
    </g>
  );
});

export function AvailabilityFloorPlanSvg({
  layout,
  unitLookup,
  selectedUnitId,
  onSelectUnitId,
  onBackgroundClick,
}: Props) {
  const ppm = PIXELS_PER_METER;
  const w = layout.canvas.width_m * ppm;
  const h = layout.canvas.height_m * ppm;
  const grid = layout.canvas.grid_size;
  const hatchId = `hatch-${useId().replace(/:/g, "")}`;

  const clusters = useMemo(() => {
    const m = clusterBlocksByUnit(layout);
    return [...m.entries()].map(([key, blocks]) => ({
      key,
      blocks,
      clusterKey: clusterUnitId(blocks),
      unit: resolveUnitFromClusterKey(clusterUnitId(blocks), unitLookup),
    }));
  }, [layout, unitLookup]);

  const gridLines = useMemo(() => {
    const lines: React.ReactNode[] = [];
    const gs = grid * ppm;
    let i = 0;
    for (let x = 0; x <= w; x += gs) {
      const bold = i % 5 === 0;
      lines.push(
        <line
          key={`v${x}`}
          x1={x}
          y1={0}
          x2={x}
          y2={h}
          stroke="#d6d3d1"
          strokeWidth={bold ? 0.4 : 0.25}
          opacity={0.15}
        />,
      );
      i++;
    }
    i = 0;
    for (let y = 0; y <= h; y += gs) {
      const bold = i % 5 === 0;
      lines.push(
        <line
          key={`h${y}`}
          x1={0}
          y1={y}
          x2={w}
          y2={y}
          stroke="#d6d3d1"
          strokeWidth={bold ? 0.4 : 0.25}
          opacity={0.15}
        />,
      );
      i++;
    }
    return lines;
  }, [grid, h, w, ppm]);

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      width="100%"
      height="100%"
      className="min-h-[280px] touch-pan-x touch-pan-y select-none"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Floor plan — room availability"
      onClick={onBackgroundClick}
    >
      <defs>
        <pattern id={hatchId} patternUnits="userSpaceOnUse" width={8} height={8}>
          <path d="M0,8 L8,0" stroke="#a8a29e" strokeWidth={0.5} />
        </pattern>
      </defs>
      <rect width={w} height={h} rx={8} fill="#fafaf9" stroke="#e7e5e4" strokeWidth={0.5} />
      <g opacity={0.15}>{gridLines}</g>
      {clusters.map((c) => (
        <UnitCluster
          key={c.key}
          blocks={c.blocks}
          ppm={ppm}
          hatchId={hatchId}
          unit={c.unit}
          selectedUnitId={selectedUnitId}
          clusterKey={c.clusterKey}
          onSelect={onSelectUnitId}
        />
      ))}
    </svg>
  );
}

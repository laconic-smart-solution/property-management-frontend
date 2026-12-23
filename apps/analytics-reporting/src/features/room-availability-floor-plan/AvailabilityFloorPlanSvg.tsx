import { forwardRef, memo, useCallback, useId, useMemo } from "react";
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

export type ViewBoxRect = { x: number; y: number; w: number; h: number };

type Props = {
  layout: LayoutJSON;
  unitLookup: Map<string, AvailabilityUnitDto>;
  selectedUnitId: number | null;
  onSelectUnitId: (unitId: number | null) => void;
  onBackgroundClick: () => void;
  /** Optional override for SVG viewBox — used by zoom/pan wrapper. */
  viewBox?: ViewBoxRect;
  /** When set, units not in this set are dimmed (e.g. don't match the free-time filter). */
  highlightedUnitIds?: Set<number> | null;
  /** Natural canvas pixel size emitted to parent so it can fit-to-container. */
  onNaturalSize?: (size: { w: number; h: number }) => void;
  /** Forwarded to the root <svg>; required for drag-pan handlers. */
  svgProps?: React.SVGProps<SVGSVGElement>;
};

const UnitCluster = memo(function UnitCluster({
  blocks,
  ppm,
  hatchId,
  unit,
  selectedUnitId,
  clusterKey,
  onSelect,
  dimmed,
}: {
  blocks: BlockData[];
  ppm: number;
  hatchId: string;
  unit: AvailabilityUnitDto | undefined;
  selectedUnitId: number | null;
  clusterKey: string | null;
  onSelect: (unitId: number | null) => void;
  dimmed: boolean;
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
        dimmed && "pointer-events-none",
      )}
      style={dimmed ? { opacity: 0.18 } : undefined}
      role={hasUnit ? "button" : undefined}
      tabIndex={hasUnit && !dimmed ? 0 : undefined}
      aria-label={
        hasUnit
          ? `${code || label}, ${sc.label}${unit?.bookings.length ? `, ${unit.bookings.length} booking(s)` : ""}`
          : "Non-room area"
      }
      aria-hidden={dimmed || undefined}
      onClick={handleClick}
      onKeyDown={handleKey}
    >
      {blocks.map((b, idx) => {
        const x = b.pos_x * ppm;
        const y = b.pos_y * ppm;
        const w = b.width_m * ppm;
        const h = b.length_m * ppm;
        const stroke = isSelected ? "#E7AE59" : sc.stroke;
        const sw = isSelected ? 3 : 1.25;
        const showFullLabels = w >= 70 && h >= 44;
        const showCodeOnly = !showFullLabels && w >= 36 && h >= 22;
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
            {/* Outer ring on selected block — easier to spot at any zoom level. */}
            {isSelected && hasUnit && idx === 0 ? (
              <rect
                x={x - 3}
                y={y - 3}
                width={w + 6}
                height={h + 6}
                rx={9}
                fill="none"
                stroke="#E7AE59"
                strokeWidth={1.5}
                strokeDasharray="4 3"
                opacity={0.85}
                pointerEvents="none"
              />
            ) : null}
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
            {idx === 0 && ud && hasUnit && showFullLabels ? (
              <>
                <text
                  x={x + 9}
                  y={y + 18}
                  fontSize={12}
                  fontWeight={700}
                  fill={sc.text}
                  pointerEvents="none"
                >
                  {code || `#${unit?.unitId}`}
                </text>
                <text
                  x={x + 9}
                  y={y + 32}
                  fontSize={10}
                  fill={sc.text}
                  opacity={0.85}
                  pointerEvents="none"
                >
                  {(label.length > 18 ? `${label.slice(0, 18)}…` : label) || "Room"}
                </text>
                {minH > 56 ? (
                  <text
                    x={x + 9}
                    y={y + h - 10}
                    fontSize={9.5}
                    fontWeight={600}
                    fill={sc.text}
                    opacity={0.75}
                    pointerEvents="none"
                  >
                    {sc.label}
                  </text>
                ) : null}
                <circle
                  cx={x + w - 11}
                  cy={y + 11}
                  r={4.5}
                  fill={sc.dot}
                  pointerEvents="none"
                />
              </>
            ) : null}
            {idx === 0 && ud && hasUnit && showCodeOnly ? (
              <>
                <text
                  x={x + w / 2}
                  y={y + h / 2 + 4}
                  fontSize={Math.min(11, Math.max(8, Math.min(w, h) * 0.22))}
                  fontWeight={700}
                  fill={sc.text}
                  textAnchor="middle"
                  pointerEvents="none"
                >
                  {code || `#${unit?.unitId}`}
                </text>
                <circle
                  cx={x + w - 7}
                  cy={y + 7}
                  r={2.5}
                  fill={sc.dot}
                  pointerEvents="none"
                />
              </>
            ) : null}
            {idx === 0 && ud && hasUnit && !showFullLabels && !showCodeOnly ? (
              <circle
                cx={x + w / 2}
                cy={y + h / 2}
                r={Math.max(2, Math.min(w, h) / 3)}
                fill={sc.dot}
                opacity={0.85}
                pointerEvents="none"
              />
            ) : null}
            {idx === 0 && isStructuralBlock(primary) ? (
              <text x={x + 8} y={y + 16} fontSize={10} fill="#78716c" pointerEvents="none">
                Corridor
              </text>
            ) : null}
          </g>
        );
      })}
      {hasUnit && unit ? (
        <title>
          {`${code || label} · ${sc.label}${
            unit.bookings.length
              ? ` · ${unit.bookings.length} booking${unit.bookings.length === 1 ? "" : "s"}`
              : ""
          }${unit.capacity ? ` · capacity ${unit.capacity}` : ""}`}
        </title>
      ) : null}
      {!unit && clusterKey && ud ? (
        <title>Unmapped on this date — {ud.code}</title>
      ) : null}
    </g>
  );
});

export const AvailabilityFloorPlanSvg = forwardRef<SVGSVGElement, Props>(
  function AvailabilityFloorPlanSvgImpl(
    {
      layout,
      unitLookup,
      selectedUnitId,
      onSelectUnitId,
      onBackgroundClick,
      viewBox,
      highlightedUnitIds,
      svgProps,
    },
    ref,
  ) {
  const ppm = PIXELS_PER_METER;
  const w = layout.canvas.width_m * ppm;
  const h = layout.canvas.height_m * ppm;
  const grid = layout.canvas.grid_size;
  const hatchId = `hatch-${useId().replace(/:/g, "")}`;
  const vb = viewBox ?? { x: 0, y: 0, w, h };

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
      ref={ref}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Floor plan — room availability"
      onClick={onBackgroundClick}
      {...svgProps}
      className={cn(
        "light-surface block h-full w-full select-none touch-none",
        svgProps?.className,
      )}
    >
      <defs>
        <pattern id={hatchId} patternUnits="userSpaceOnUse" width={8} height={8}>
          <path d="M0,8 L8,0" stroke="#a8a29e" strokeWidth={0.5} />
        </pattern>
      </defs>
      <rect width={w} height={h} rx={8} fill="#fafaf9" stroke="#e7e5e4" strokeWidth={0.5} />
      <g opacity={0.15}>{gridLines}</g>
      {clusters.map((c) => {
        const dimmed =
          highlightedUnitIds != null &&
          (c.unit == null || !highlightedUnitIds.has(c.unit.unitId));
        return (
          <UnitCluster
            key={c.key}
            blocks={c.blocks}
            ppm={ppm}
            hatchId={hatchId}
            unit={c.unit}
            selectedUnitId={selectedUnitId}
            clusterKey={c.clusterKey}
            onSelect={onSelectUnitId}
            dimmed={dimmed}
          />
        );
      })}
    </svg>
  );
});

/** Natural pixel size of the SVG canvas — useful for fit-to-container math. */
export function getFloorPlanNaturalSize(layout: LayoutJSON): { w: number; h: number } {
  return {
    w: layout.canvas.width_m * PIXELS_PER_METER,
    h: layout.canvas.height_m * PIXELS_PER_METER,
  };
}

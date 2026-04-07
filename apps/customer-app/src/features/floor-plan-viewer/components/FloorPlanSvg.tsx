import { memo, useCallback, useId, useMemo } from "react";
import type { BlockData, UnitType } from "@property-management/features/floor-plan/floor-plan.types";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import { cn } from "@repo/ui";
import { PIXELS_PER_METER, STATUS_COLORS, UNIT_TYPE_COLORS } from "../constants";
import type { UnitAvailability } from "../types";
import {
  clusterBlocksByUnit,
  clusterUnitId,
  isBookableCluster,
  isStructuralBlock,
} from "../lib/group-units";

type Props = {
  layout: LayoutJSON;
  availabilityByUnitId: Map<string, UnitAvailability>;
  selectedUnitId: string | null;
  filterType: UnitType | "ALL";
  onSelectUnit: (unitId: string | null) => void;
  onBackgroundClick: () => void;
};

function areaSqm(blocks: BlockData[]): number {
  return blocks.reduce((s, b) => s + b.width_m * b.length_m, 0);
}

const UnitCluster = memo(function UnitCluster({
  blocks,
  ppm,
  hatchId,
  availability,
  selectedUnitId,
  filterType,
  unitId,
  bookable,
  onSelect,
}: {
  blocks: BlockData[];
  ppm: number;
  hatchId: string;
  availability: UnitAvailability | undefined;
  selectedUnitId: string | null;
  filterType: UnitType | "ALL";
  unitId: string | null;
  bookable: boolean;
  onSelect: (id: string | null) => void;
}) {
  const ud = blocks[0]?.unit_data;
  const type: UnitType | null = ud?.type ?? null;
  const status = availability?.status ?? "available";
  const typeColors = type ? UNIT_TYPE_COLORS[type] : { fill: "#f5f5f4", stroke: "#a8a29e", text: "#44403c" };
  const sc = STATUS_COLORS[status];

  const filteredOut =
    Boolean(bookable && type && filterType !== "ALL" && type !== filterType);

  const isSelected = unitId != null && selectedUnitId === unitId;
  const booked = status === "booked";
  const maintenance = status === "maintenance";
  const isUnavailable = !bookable || booked || maintenance;

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!bookable || isUnavailable || filteredOut) return;
      if (unitId) onSelect(unitId);
    },
    [bookable, filteredOut, isUnavailable, onSelect, unitId],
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
  const bx = primary.pos_x * ppm;
  const by = primary.pos_y * ppm;
  const bw = primary.width_m * ppm;
  const bh = primary.length_m * ppm;

  const label = ud?.name ?? "Area";
  const code = ud?.code ?? "";
  const cap = ud?.capacity ?? 0;

  return (
    <g
      className={cn(
        "unit-block transition-[opacity] duration-150 ease-out will-change-[opacity]",
        filteredOut && "pointer-events-none opacity-30",
        !filteredOut && bookable && !isUnavailable && "cursor-pointer hover:opacity-85",
        isUnavailable && "cursor-not-allowed",
      )}
      role={bookable && !isUnavailable ? "button" : undefined}
      tabIndex={bookable && !isUnavailable && !filteredOut ? 0 : undefined}
      aria-disabled={isUnavailable || filteredOut ? true : undefined}
      aria-label={
        ud
          ? `${ud.name}, ${ud.capacity} person capacity, ${sc.label}`
          : "Non-bookable area"
      }
      onClick={handleClick}
      onKeyDown={handleKey}
    >
      {blocks.map((b, idx) => {
        const x = b.pos_x * ppm;
        const y = b.pos_y * ppm;
        const w = b.width_m * ppm;
        const h = b.length_m * ppm;
        const stroke = isSelected ? "#E7AE59" : typeColors.stroke;
        const sw = isSelected ? 2.5 : 1;
        return (
          <g key={b.block_id}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={6}
              fill={typeColors.fill}
              stroke={stroke}
              strokeWidth={sw}
              className="focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
            {booked ? (
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                rx={6}
                fill={`url(#${hatchId})`}
                opacity={0.35}
                pointerEvents="none"
              />
            ) : null}
            {idx === 0 && ud ? (
              <>
                <text
                  x={x + 8}
                  y={y + 16}
                  fontSize={11}
                  fontWeight={500}
                  fill={typeColors.text}
                  pointerEvents="none"
                >
                  {code}
                </text>
                <text
                  x={x + 8}
                  y={y + 30}
                  fontSize={9}
                  fill={typeColors.text}
                  opacity={0.7}
                  pointerEvents="none"
                >
                  {label.length > 18 ? `${label.slice(0, 18)}…` : label}
                </text>
                {minH > 50 ? (
                  <text
                    x={x + 8}
                    y={y + h - 10}
                    fontSize={9}
                    fill={typeColors.text}
                    opacity={0.5}
                    pointerEvents="none"
                  >
                    {cap}p · {areaSqm(blocks).toFixed(0)} sqm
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
    </g>
  );
});

export function FloorPlanSvg({
  layout,
  availabilityByUnitId,
  selectedUnitId,
  filterType,
  onSelectUnit,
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
      unitId: clusterUnitId(blocks),
      bookable: isBookableCluster(blocks),
    }));
  }, [layout]);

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
      className="min-h-[280px] touch-pan-x touch-pan-y touch-pinch-zoom select-none"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Floor plan map"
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
          availability={c.unitId ? availabilityByUnitId.get(c.unitId) : undefined}
          selectedUnitId={selectedUnitId}
          filterType={filterType}
          unitId={c.unitId}
          bookable={c.bookable}
          onSelect={onSelectUnit}
        />
      ))}
    </svg>
  );
}

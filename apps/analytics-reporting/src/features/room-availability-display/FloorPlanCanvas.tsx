import { useCallback, useId, useMemo } from "react";
import type { BlockData, LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import { cn } from "@repo/ui";
import { AVAILABILITY_PLAN_STYLES } from "../room-availability-floor-plan/availability-plan-styles";
import {
  clusterBlocksByUnit,
  isStructuralBlock,
} from "../room-availability-floor-plan/lib/group-units";
import type { FloorPlanRoom } from "./floor-plan-rooms";
import { FloorPlanViewport, type FloorPlanRect } from "./FloorPlanViewport";

const PPM = 30;
const PAD = 20;

type Props = {
  layout: LayoutJSON;
  rooms: FloorPlanRoom[];
  selectedKey: string | null;
  onSelect: (room: FloorPlanRoom) => void;
  className?: string;
  showChrome?: boolean;
  /** Dim non-selected rooms and block clicking them. */
  dimUnselected?: boolean;
};

function contentViewBox(layout: LayoutJSON): FloorPlanRect {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const b of layout.blocks) {
    const x = b.pos_x * PPM;
    const y = b.pos_y * PPM;
    const w = b.width_m * PPM;
    const h = b.length_m * PPM;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + w);
    maxY = Math.max(maxY, y + h);
  }
  if (!Number.isFinite(minX)) {
    return { x: 0, y: 0, w: layout.canvas.width_m * PPM, h: layout.canvas.height_m * PPM };
  }
  return {
    x: minX - PAD,
    y: minY - PAD,
    w: Math.max(1, maxX - minX + PAD * 2),
    h: Math.max(1, maxY - minY + PAD * 2),
  };
}

export function FloorPlanCanvas({
  layout,
  rooms,
  selectedKey,
  onSelect,
  className,
  showChrome = true,
  dimUnselected = false,
}: Props) {
  const hatchId = `hatch-${useId().replace(/:/g, "")}`;
  const vb = useMemo(() => contentViewBox(layout), [layout]);
  const roomByKey = useMemo(() => new Map(rooms.map((r) => [r.key, r])), [rooms]);
  const clusters = useMemo(() => [...clusterBlocksByUnit(layout).entries()], [layout]);

  return (
    <FloorPlanViewport
      content={vb}
      rooms={rooms}
      onSelect={onSelect}
      className={className}
      showChrome={showChrome}
    >
      <defs>
        <pattern id={hatchId} patternUnits="userSpaceOnUse" width={8} height={8}>
          <path d="M0,8 L8,0" stroke="#a8a29e" strokeWidth={0.5} />
        </pattern>
        <filter id={`${hatchId}-glow`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="0" stdDeviation="4.5" floodColor="#E7AE59" floodOpacity="0.9" />
        </filter>
      </defs>
      {clusters.map(([key, blocks]) => (
        <UnitShape
          key={key}
          clusterKey={key}
          blocks={blocks}
          room={roomByKey.get(key)}
          selected={selectedKey === key}
          dimmed={dimUnselected && selectedKey != null && selectedKey !== key}
          hatchId={hatchId}
          onSelect={onSelect}
        />
      ))}
    </FloorPlanViewport>
  );
}

function UnitShape({
  clusterKey,
  blocks,
  room,
  selected,
  dimmed,
  hatchId,
  onSelect,
}: {
  clusterKey: string;
  blocks: BlockData[];
  room: FloorPlanRoom | undefined;
  selected: boolean;
  dimmed: boolean;
  hatchId: string;
  onSelect: (room: FloorPlanRoom) => void;
}) {
  const primary = blocks[0];
  const structural = primary ? isStructuralBlock(primary) : true;
  const isFacility = Boolean(room?.isFacility || (room && !room.bookable && !room.rentable));
  const status = isFacility ? "DISABLED" : (room?.status ?? "AVAILABLE");
  const sc = AVAILABILITY_PLAN_STYLES[status] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE;
  const clickable = Boolean(room) && !dimmed && !structural && !isFacility && Boolean(room?.bookable || room?.rentable);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (!room || dimmed || isFacility || (!room.bookable && !room.rentable)) return;
      onSelect(room);
    },
    [dimmed, onSelect, room, isFacility],
  );

  return (
    <g
      data-room-key={clickable ? room?.key : undefined}
      className={cn(clickable ? "cursor-pointer hover:opacity-90" : "cursor-default", dimmed && "pointer-events-none")}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : undefined}
      aria-disabled={dimmed || isFacility || undefined}
      aria-label={
        room
          ? isFacility
            ? `${room.code || room.name}, Facility Area`
            : `${room.code || room.name}, ${sc.label}`
          : structural
            ? "Corridor"
            : clusterKey
      }
      onClick={clickable ? handleClick : undefined}
      onKeyDown={(e) => {
        if (!clickable) return;
        if (e.key !== "Enter" && e.key !== " ") return;
        e.preventDefault();
        handleClick(e as unknown as React.MouseEvent);
      }}
    >
      {blocks.map((b, idx) => {
        const x = b.pos_x * PPM;
        const y = b.pos_y * PPM;
        const w = b.width_m * PPM;
        const h = b.length_m * PPM;
        const showFull = w >= 70 && h >= 44;
        const showCode = !showFull && w >= 36 && h >= 22;
        return (
          <g key={`${b.block_id}-${idx}`} opacity={dimmed && !structural ? 0.28 : 1}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx={6}
              fill={structural ? "#f5f5f4" : sc.fill}
              stroke={selected ? "#C58A1E" : structural ? "#d6d3d1" : sc.stroke}
              strokeWidth={selected ? 4.5 : 1.25}
              filter={selected && idx === 0 ? `url(#${hatchId}-glow)` : undefined}
            />
            {selected && idx === 0 ? (
              <rect
                x={x - 5}
                y={y - 5}
                width={w + 10}
                height={h + 10}
                rx={10}
                fill="none"
                stroke="#E7AE59"
                strokeWidth={3}
                pointerEvents="none"
              />
            ) : null}
            {(status === "OCCUPIED" || status === "MAINTENANCE") && !structural ? (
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
            {idx === 0 && structural ? (
              <text x={x + 8} y={y + 16} fontSize={10} fill="#78716c" pointerEvents="none">
                Corridor
              </text>
            ) : null}
            {idx === 0 && room && showFull ? (
              <>
                <text x={x + 9} y={y + 18} fontSize={12} fontWeight={700} fill={sc.text} pointerEvents="none">
                  {room.code || room.name}
                </text>
                <text x={x + 9} y={y + 32} fontSize={10} fill={sc.text} opacity={0.85} pointerEvents="none">
                  {room.name.length > 18 ? `${room.name.slice(0, 18)}…` : room.name}
                </text>
                {h > 56 ? (
                  <text x={x + 9} y={y + h - 10} fontSize={9.5} fontWeight={600} fill={sc.text} opacity={0.75} pointerEvents="none">
                    {sc.label}
                  </text>
                ) : null}
                <circle cx={x + w - 11} cy={y + 11} r={4.5} fill={sc.dot} pointerEvents="none" />
              </>
            ) : null}
            {idx === 0 && room && showCode ? (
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
                  {room.code || room.name}
                </text>
                <circle cx={x + w - 7} cy={y + 7} r={2.5} fill={sc.dot} pointerEvents="none" />
              </>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

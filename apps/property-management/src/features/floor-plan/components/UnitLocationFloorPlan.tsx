import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Maximize2, LayoutGrid, Minus, Plus } from "lucide-react";
import { Skeleton } from "@repo/ui";
import { cn } from "@property-management/lib/cn";
import {
  DEFAULT_BLOCK_COLOR,
  PIXELS_PER_METER,
  UNIT_TYPE_COLORS,
} from "../floor-plan.constants";
import type { BlockData, LayoutJSON } from "../floor-plan.types";
import { parseFloorLayoutJson } from "../layout-json";

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 8;
const ZOOM_STEP = 1.2;
const WHEEL_SENSITIVITY = 0.0018;

type Props = {
  /** Raw floor.layout JSON from the backend; this component parses it. */
  floorLayoutJson: string | null | undefined;
  /** Numeric id of the unit to highlight on the plan. */
  highlightUnitId?: number | null;
  /** Falls back to the unit's stored layout JSON if the floor plan has no `unit_id` link yet. */
  highlightBlockIds?: string[];
  loading?: boolean;
  className?: string;
  /** Pixel height of the viewer (defaults to 420). */
  height?: number;
};

type ViewState = { zoom: number; offsetX: number; offsetY: number };
type ViewBox = { x: number; y: number; w: number; h: number };

/**
 * Read-only floor plan viewer with zoom + pan, used on the Unit detail page to
 * answer "where is this unit on the floor?" at a glance.
 *
 * Mirrors the analytics room-availability viewer UX (wheel-zoom focal point,
 * drag-pan, fit-to-rooms default view), but uses unit-type colors instead of
 * availability state and highlights exactly one unit.
 */
export function UnitLocationFloorPlan({
  floorLayoutJson,
  highlightUnitId,
  highlightBlockIds,
  loading = false,
  className,
  height = 420,
}: Props) {
  const layout = useMemo(
    () => parseFloorLayoutJson(floorLayoutJson) ?? null,
    [floorLayoutJson],
  );

  if (loading) {
    return (
      <Skeleton className={cn("w-full rounded-lg", className)} style={{ height }} />
    );
  }

  if (!layout || layout.blocks.length === 0) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50/70 p-6 text-center",
          className,
        )}
        style={{ minHeight: height }}
      >
        <LayoutGrid className="size-7 text-stone-300" aria-hidden />
        <p className="text-sm font-medium text-stone-700">
          No floor plan yet for this floor
        </p>
        <p className="max-w-xs text-xs text-stone-500">
          Add a layout from the floor's "Floor plan" tab so this unit can be located visually.
        </p>
      </div>
    );
  }

  return (
    <UnitLocationFloorPlanInner
      layout={layout}
      highlightUnitId={highlightUnitId ?? null}
      highlightBlockIds={highlightBlockIds ?? []}
      className={className}
      height={height}
    />
  );
}

function UnitLocationFloorPlanInner({
  layout,
  highlightUnitId,
  highlightBlockIds,
  className,
  height,
}: {
  layout: LayoutJSON;
  highlightUnitId: number | null;
  highlightBlockIds: string[];
  className?: string;
  height: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hintId = useId();
  const hatchId = `unit-hatch-${useId().replace(/:/g, "")}`;

  const natural = useMemo(
    () => ({
      w: layout.canvas.width_m * PIXELS_PER_METER,
      h: layout.canvas.height_m * PIXELS_PER_METER,
    }),
    [layout],
  );

  /** "100%" view = bounding box around all blocks (with padding). */
  const baseBounds: ViewBox = useMemo(() => {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const b of layout.blocks) {
      const x1 = b.pos_x * PIXELS_PER_METER;
      const y1 = b.pos_y * PIXELS_PER_METER;
      const x2 = (b.pos_x + b.width_m) * PIXELS_PER_METER;
      const y2 = (b.pos_y + b.length_m) * PIXELS_PER_METER;
      if (x1 < minX) minX = x1;
      if (y1 < minY) minY = y1;
      if (x2 > maxX) maxX = x2;
      if (y2 > maxY) maxY = y2;
    }
    if (!Number.isFinite(minX)) return { x: 0, y: 0, w: natural.w, h: natural.h };
    const padX = Math.max(24, (maxX - minX) * 0.08);
    const padY = Math.max(24, (maxY - minY) * 0.08);
    const x = Math.max(0, minX - padX);
    const y = Math.max(0, minY - padY);
    const w = Math.min(natural.w - x, maxX - minX + padX * 2);
    const h = Math.min(natural.h - y, maxY - minY + padY * 2);
    return { x, y, w, h };
  }, [layout, natural.w, natural.h]);

  const [view, setView] = useState<ViewState>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
    pointerId: number;
  } | null>(null);

  useEffect(() => {
    setView({ zoom: 1, offsetX: 0, offsetY: 0 });
  }, [baseBounds.x, baseBounds.y, baseBounds.w, baseBounds.h]);

  const viewBox = useMemo(
    () => ({
      x: baseBounds.x + view.offsetX,
      y: baseBounds.y + view.offsetY,
      w: baseBounds.w / view.zoom,
      h: baseBounds.h / view.zoom,
    }),
    [baseBounds, view],
  );

  const clampOffset = useCallback(
    (offsetX: number, offsetY: number, zoom: number) => {
      const vw = baseBounds.w / zoom;
      const vh = baseBounds.h / zoom;
      const slackX = Math.max(natural.w * 0.05, baseBounds.w * 0.2);
      const slackY = Math.max(natural.h * 0.05, baseBounds.h * 0.2);
      const minOffX = -baseBounds.x - slackX;
      const maxOffX = natural.w - baseBounds.x - vw + slackX;
      const minOffY = -baseBounds.y - slackY;
      const maxOffY = natural.h - baseBounds.y - vh + slackY;
      return {
        x: Math.max(minOffX, Math.min(maxOffX, offsetX)),
        y: Math.max(minOffY, Math.min(maxOffY, offsetY)),
      };
    },
    [baseBounds, natural],
  );

  const setZoomAroundContainerPoint = useCallback(
    (nextZoom: number, anchorClientX: number | null, anchorClientY: number | null) => {
      const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, nextZoom));
      const el = containerRef.current;
      if (!el) {
        setView((prev) => ({ ...prev, zoom: z }));
        return;
      }
      const rect = el.getBoundingClientRect();
      const cx = anchorClientX != null ? anchorClientX - rect.left : rect.width / 2;
      const cy = anchorClientY != null ? anchorClientY - rect.top : rect.height / 2;

      setView((prev) => {
        const prevVbW = baseBounds.w / prev.zoom;
        const prevVbH = baseBounds.h / prev.zoom;
        const scaleX = prevVbW / rect.width;
        const scaleY = prevVbH / rect.height;
        const worldX = baseBounds.x + prev.offsetX + cx * scaleX;
        const worldY = baseBounds.y + prev.offsetY + cy * scaleY;
        const newVbW = baseBounds.w / z;
        const newVbH = baseBounds.h / z;
        const newScaleX = newVbW / rect.width;
        const newScaleY = newVbH / rect.height;
        const next = clampOffset(
          worldX - cx * newScaleX - baseBounds.x,
          worldY - cy * newScaleY - baseBounds.y,
          z,
        );
        return { zoom: z, offsetX: next.x, offsetY: next.y };
      });
    },
    [baseBounds, clampOffset],
  );

  const reset = useCallback(() => setView({ zoom: 1, offsetX: 0, offsetY: 0 }), []);
  const zoomIn = useCallback(
    () => setZoomAroundContainerPoint(view.zoom * ZOOM_STEP, null, null),
    [setZoomAroundContainerPoint, view.zoom],
  );
  const zoomOut = useCallback(
    () => setZoomAroundContainerPoint(view.zoom / ZOOM_STEP, null, null),
    [setZoomAroundContainerPoint, view.zoom],
  );

  /** Focus the highlighted unit when the user clicks "Find unit". */
  const focusHighlight = useCallback(() => {
    const targets = layout.blocks.filter((b) =>
      blockMatchesHighlight(b, highlightUnitId, highlightBlockIds),
    );
    if (targets.length === 0) {
      reset();
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const b of targets) {
      const x1 = b.pos_x * PIXELS_PER_METER;
      const y1 = b.pos_y * PIXELS_PER_METER;
      const x2 = (b.pos_x + b.width_m) * PIXELS_PER_METER;
      const y2 = (b.pos_y + b.length_m) * PIXELS_PER_METER;
      if (x1 < minX) minX = x1;
      if (y1 < minY) minY = y1;
      if (x2 > maxX) maxX = x2;
      if (y2 > maxY) maxY = y2;
    }
    const padX = Math.max(48, (maxX - minX) * 0.6);
    const padY = Math.max(48, (maxY - minY) * 0.6);
    const targetW = Math.max(maxX - minX + padX * 2, 60);
    const targetH = Math.max(maxY - minY + padY * 2, 60);
    const zoom = Math.min(
      MAX_ZOOM,
      Math.max(
        MIN_ZOOM,
        Math.min(baseBounds.w / targetW, baseBounds.h / targetH),
      ),
    );
    const newVbW = baseBounds.w / zoom;
    const newVbH = baseBounds.h / zoom;
    const targetCx = (minX + maxX) / 2;
    const targetCy = (minY + maxY) / 2;
    const next = clampOffset(
      targetCx - newVbW / 2 - baseBounds.x,
      targetCy - newVbH / 2 - baseBounds.y,
      zoom,
    );
    setView({ zoom, offsetX: next.x, offsetY: next.y });
  }, [baseBounds, clampOffset, highlightBlockIds, highlightUnitId, layout, reset]);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= 0) return;
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * WHEEL_SENSITIVITY);
      setZoomAroundContainerPoint(view.zoom * factor, e.clientX, e.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setZoomAroundContainerPoint, view.zoom]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.button !== 1) return;
      e.preventDefault();
      panStateRef.current = {
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffsetX: view.offsetX,
        startOffsetY: view.offsetY,
        pointerId: e.pointerId,
      };
      setIsPanning(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [view.offsetX, view.offsetY],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const st = panStateRef.current;
      if (!st || st.pointerId !== e.pointerId) return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scaleX = baseBounds.w / view.zoom / rect.width;
      const scaleY = baseBounds.h / view.zoom / rect.height;
      const dx = (e.clientX - st.startClientX) * scaleX;
      const dy = (e.clientY - st.startClientY) * scaleY;
      const next = clampOffset(st.startOffsetX - dx, st.startOffsetY - dy, view.zoom);
      setView((prev) => ({ ...prev, offsetX: next.x, offsetY: next.y }));
    },
    [baseBounds.h, baseBounds.w, clampOffset, view.zoom],
  );

  const endPan = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (panStateRef.current && panStateRef.current.pointerId === e.pointerId) {
      panStateRef.current = null;
      setIsPanning(false);
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
  }, []);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const panAmount = 40 / view.zoom;
      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomIn();
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        zoomOut();
      } else if (e.key === "0") {
        e.preventDefault();
        reset();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        focusHighlight();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setView((prev) => {
          const next = clampOffset(prev.offsetX - panAmount, prev.offsetY, prev.zoom);
          return { ...prev, offsetX: next.x, offsetY: next.y };
        });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setView((prev) => {
          const next = clampOffset(prev.offsetX + panAmount, prev.offsetY, prev.zoom);
          return { ...prev, offsetX: next.x, offsetY: next.y };
        });
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setView((prev) => {
          const next = clampOffset(prev.offsetX, prev.offsetY - panAmount, prev.zoom);
          return { ...prev, offsetX: next.x, offsetY: next.y };
        });
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setView((prev) => {
          const next = clampOffset(prev.offsetX, prev.offsetY + panAmount, prev.zoom);
          return { ...prev, offsetX: next.x, offsetY: next.y };
        });
      }
    },
    [clampOffset, focusHighlight, reset, view.zoom, zoomIn, zoomOut],
  );

  const zoomPercent = Math.round(view.zoom * 100);
  const isCustomView = view.zoom !== 1 || view.offsetX !== 0 || view.offsetY !== 0;
  const hasHighlight = layout.blocks.some((b) =>
    blockMatchesHighlight(b, highlightUnitId, highlightBlockIds),
  );

  return (
    <div className={cn("relative", className)}>
      <div
        ref={containerRef}
        className={cn(
          "relative w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60",
          isPanning ? "cursor-grabbing" : "cursor-grab",
        )}
        style={{ minHeight: height, height }}
        role="application"
        aria-label="Floor plan. Drag to pan, scroll to zoom, arrow keys to pan, plus or minus to zoom, F to focus the highlighted unit."
        aria-describedby={hintId}
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onPointerLeave={endPan}
        onKeyDown={onKeyDown}
      >
        <span id={hintId} className="sr-only">
          Floor plan with this unit highlighted. Mouse wheel zooms, drag pans. Arrow keys also pan,
          plus or minus zooms, 0 resets, F focuses the highlighted unit.
        </span>

        <svg
          viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Floor plan with this unit highlighted"
          className="light-surface block h-full w-full select-none touch-none"
        >
          <defs>
            <pattern id={hatchId} patternUnits="userSpaceOnUse" width={8} height={8}>
              <path d="M0,8 L8,0" stroke="#E7AE59" strokeWidth={0.8} />
            </pattern>
          </defs>
          <rect
            width={natural.w}
            height={natural.h}
            rx={8}
            fill="#fafaf9"
            stroke="#e7e5e4"
            strokeWidth={0.5}
          />

          {layout.blocks.map((b, idx) => {
            const x = b.pos_x * PIXELS_PER_METER;
            const y = b.pos_y * PIXELS_PER_METER;
            const w = b.width_m * PIXELS_PER_METER;
            const h = b.length_m * PIXELS_PER_METER;
            const isTarget = blockMatchesHighlight(b, highlightUnitId, highlightBlockIds);
            const palette = paletteForBlock(b);
            const center = { cx: x + w / 2, cy: y + h / 2 };
            const showFull = w >= 70 && h >= 44;
            const showCode = !showFull && w >= 36 && h >= 22;
            return (
              <g key={`${b.block_id}-${idx}`}>
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={6}
                  fill={palette.fill}
                  stroke={isTarget ? "#E7AE59" : palette.stroke}
                  strokeWidth={isTarget ? 2.8 : 1.1}
                  opacity={hasHighlight && !isTarget ? 0.45 : 1}
                />
                {isTarget ? (
                  <>
                    <rect
                      x={x - 4}
                      y={y - 4}
                      width={w + 8}
                      height={h + 8}
                      rx={9}
                      fill="none"
                      stroke="#E7AE59"
                      strokeWidth={1.5}
                      strokeDasharray="4 3"
                      opacity={0.9}
                    />
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      rx={6}
                      fill={`url(#${hatchId})`}
                      opacity={0.18}
                    />
                  </>
                ) : null}

                {b.unit_data && showFull ? (
                  <>
                    <text
                      x={x + 9}
                      y={y + 18}
                      fontSize={12}
                      fontWeight={700}
                      fill={palette.text}
                    >
                      {b.unit_data.code || "—"}
                    </text>
                    <text
                      x={x + 9}
                      y={y + 32}
                      fontSize={10}
                      fill={palette.text}
                      opacity={0.85}
                    >
                      {truncate(b.unit_data.name ?? "", 18)}
                    </text>
                  </>
                ) : null}
                {b.unit_data && showCode ? (
                  <text
                    x={center.cx}
                    y={center.cy + 4}
                    fontSize={Math.min(11, Math.max(8, Math.min(w, h) * 0.22))}
                    fontWeight={700}
                    fill={palette.text}
                    textAnchor="middle"
                  >
                    {b.unit_data.code || "—"}
                  </text>
                ) : null}
                {!b.unit_data && showCode ? (
                  <text
                    x={center.cx}
                    y={center.cy + 4}
                    fontSize={10}
                    fill="#78716c"
                    textAnchor="middle"
                  >
                    Corridor
                  </text>
                ) : null}
                {b.unit_data ? (
                  <title>
                    {`${b.unit_data.code ?? ""} · ${b.unit_data.name ?? ""}${
                      isTarget ? " · selected unit" : ""
                    }`}
                  </title>
                ) : null}
              </g>
            );
          })}
        </svg>

        {/* Floating zoom toolbar (top-right). */}
        <div className="pointer-events-none absolute right-3 top-3 z-10 flex items-center gap-2">
          <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-lg border border-stone-200 bg-white/95 px-1 py-0.5 shadow-sm backdrop-blur">
            <button
              type="button"
              onClick={zoomOut}
              className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
              aria-label="Zoom out"
              title="Zoom out (− key)"
            >
              <Minus className="size-3.5" aria-hidden />
            </button>
            <span
              className="min-w-[3rem] px-1 text-center text-[11px] font-medium tabular-nums text-stone-700"
              aria-live="polite"
              aria-atomic
            >
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={zoomIn}
              className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
              aria-label="Zoom in"
              title="Zoom in (+ key)"
            >
              <Plus className="size-3.5" aria-hidden />
            </button>
            {isCustomView ? (
              <>
                <span className="mx-0.5 h-4 w-px bg-stone-200" aria-hidden />
                <button
                  type="button"
                  onClick={reset}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
                  aria-label="Fit floor plan to rooms"
                  title="Fit to rooms (0 key)"
                >
                  <Maximize2 className="size-3" aria-hidden /> Fit
                </button>
              </>
            ) : null}
            {hasHighlight ? (
              <>
                <span className="mx-0.5 h-4 w-px bg-stone-200" aria-hidden />
                <button
                  type="button"
                  onClick={focusHighlight}
                  className="inline-flex items-center gap-1 rounded-md bg-[#E7AE59] px-2 py-1 text-[11px] font-medium text-white shadow-sm transition-colors hover:bg-[#D49A42] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
                  aria-label="Focus this unit"
                  title="Focus this unit (F key)"
                >
                  Find unit
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>
      {!hasHighlight && layout.blocks.length > 0 ? (
        <p className="mt-2 text-[11px] text-amber-700">
          This unit isn't placed on the floor plan yet — open the floor's "Floor plan" tab to add it.
        </p>
      ) : null}
    </div>
  );
}

function paletteForBlock(b: BlockData) {
  const ud = b.unit_data;
  if (ud?.unitTypeColor) {
    return colorsFromHex(ud.unitTypeColor);
  }
  const t = ud?.type;
  if (t && UNIT_TYPE_COLORS[t]) return UNIT_TYPE_COLORS[t];
  return DEFAULT_BLOCK_COLOR;
}

function colorsFromHex(hex: string) {
  const h = hex.replace("#", "").trim();
  if (h.length !== 6) return DEFAULT_BLOCK_COLOR;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return {
    fill: `rgba(${r},${g},${b},0.14)`,
    stroke: `#${h}`,
    text: `rgb(${Math.max(0, Math.floor(r * 0.35))},${Math.max(0, Math.floor(g * 0.35))},${Math.max(0, Math.floor(b * 0.35))})`,
  };
}

function truncate(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

function blockMatchesHighlight(
  b: BlockData,
  unitId: number | null,
  blockIds: string[],
): boolean {
  if (unitId != null && b.unit_id) {
    const asNum = Number(b.unit_id);
    if (Number.isFinite(asNum) && asNum === unitId) return true;
  }
  if (blockIds.length > 0 && blockIds.includes(b.block_id)) return true;
  return false;
}

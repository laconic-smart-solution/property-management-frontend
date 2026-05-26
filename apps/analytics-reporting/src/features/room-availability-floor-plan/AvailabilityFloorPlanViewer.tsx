import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Maximize2, Minus, Move, Plus, RotateCcw } from "lucide-react";
import { cn } from "@repo/ui";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import type { AvailabilityUnitDto } from "@analytics-reporting/shared/types/prty-availability-api.types";
import {
  AvailabilityFloorPlanSvg,
  getFloorPlanNaturalSize,
  type ViewBoxRect,
} from "./AvailabilityFloorPlanSvg";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 6;
const ZOOM_STEP = 1.2;
const WHEEL_SENSITIVITY = 0.0018;

type Props = {
  layout: LayoutJSON;
  unitLookup: Map<string, AvailabilityUnitDto>;
  selectedUnitId: number | null;
  onSelectUnitId: (unitId: number | null) => void;
  highlightedUnitIds?: Set<number> | null;
  className?: string;
  /** Min CSS height of the viewer area (defaults to 480px). */
  minHeight?: number;
};

type ViewState = { zoom: number; offsetX: number; offsetY: number };

/**
 * Interactive zoom + pan wrapper for the room-availability floor plan.
 *
 * Zoom works by shrinking the SVG viewBox around a focal point; pan is a viewBox
 * translate. Wheel-zooms keep the point under the cursor stationary, matching
 * the floor plan editor's UX without pulling in Konva.
 */
export function AvailabilityFloorPlanViewer({
  layout,
  unitLookup,
  selectedUnitId,
  onSelectUnitId,
  highlightedUnitIds,
  className,
  minHeight = 480,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const natural = useMemo(() => getFloorPlanNaturalSize(layout), [layout]);

  const [view, setView] = useState<ViewState>({ zoom: 1, offsetX: 0, offsetY: 0 });
  const [hint, setHint] = useState<string | null>(null);
  const hintId = useId();
  const [isPanning, setIsPanning] = useState(false);
  const panStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
    pointerId: number;
  } | null>(null);

  const viewBox: ViewBoxRect = useMemo(
    () => ({
      x: view.offsetX,
      y: view.offsetY,
      w: natural.w / view.zoom,
      h: natural.h / view.zoom,
    }),
    [natural, view],
  );

  const clampOffset = useCallback(
    (offsetX: number, offsetY: number, zoom: number) => {
      const vw = natural.w / zoom;
      const vh = natural.h / zoom;
      const slackX = Math.max(natural.w, vw) * 0.25;
      const slackY = Math.max(natural.h, vh) * 0.25;
      return {
        x: Math.max(-slackX, Math.min(natural.w - vw + slackX, offsetX)),
        y: Math.max(-slackY, Math.min(natural.h - vh + slackY, offsetY)),
      };
    },
    [natural],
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
        const prevVbW = natural.w / prev.zoom;
        const prevVbH = natural.h / prev.zoom;
        const scaleX = prevVbW / rect.width;
        const scaleY = prevVbH / rect.height;
        const worldX = prev.offsetX + cx * scaleX;
        const worldY = prev.offsetY + cy * scaleY;
        const newVbW = natural.w / z;
        const newVbH = natural.h / z;
        const newScaleX = newVbW / rect.width;
        const newScaleY = newVbH / rect.height;
        const nextOffset = clampOffset(
          worldX - cx * newScaleX,
          worldY - cy * newScaleY,
          z,
        );
        return { zoom: z, offsetX: nextOffset.x, offsetY: nextOffset.y };
      });
    },
    [clampOffset, natural],
  );

  const reset = useCallback(() => {
    setView({ zoom: 1, offsetX: 0, offsetY: 0 });
  }, []);

  const zoomIn = useCallback(() => {
    setZoomAroundContainerPoint(view.zoom * ZOOM_STEP, null, null);
  }, [setZoomAroundContainerPoint, view.zoom]);

  const zoomOut = useCallback(() => {
    setZoomAroundContainerPoint(view.zoom / ZOOM_STEP, null, null);
  }, [setZoomAroundContainerPoint, view.zoom]);

  /** Wheel zoom — passive: false so we can preventDefault. */
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
        e.preventDefault();
        const factor = Math.exp(-e.deltaY * WHEEL_SENSITIVITY);
        setZoomAroundContainerPoint(view.zoom * factor, e.clientX, e.clientY);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setZoomAroundContainerPoint, view.zoom]);

  /** Drag-to-pan. Only initiates when click lands on the SVG background (the floor rect), not on a unit. */
  const onPointerDownCapture = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      // Middle button or space-modified left = always pan.
      const isPanButton = e.button === 1 || (e.button === 0 && (e.altKey || e.metaKey));
      // Otherwise only pan when the press didn't target a unit (so rooms stay clickable).
      const target = e.target as Element | null;
      const onUnit = target?.closest('[role="button"]');
      if (!isPanButton && onUnit) return;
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
      const scaleX = natural.w / view.zoom / rect.width;
      const scaleY = natural.h / view.zoom / rect.height;
      const dx = (e.clientX - st.startClientX) * scaleX;
      const dy = (e.clientY - st.startClientY) * scaleY;
      const next = clampOffset(st.startOffsetX - dx, st.startOffsetY - dy, view.zoom);
      setView((prev) => ({ ...prev, offsetX: next.x, offsetY: next.y }));
    },
    [clampOffset, natural, view.zoom],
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

  /** Keyboard pan + zoom when viewer focused. */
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
    [clampOffset, reset, view.zoom, zoomIn, zoomOut],
  );

  // One-time hint about scroll-to-zoom on first hover at default zoom.
  useEffect(() => {
    if (view.zoom !== 1) setHint(null);
  }, [view.zoom]);

  const zoomPercent = Math.round(view.zoom * 100);

  return (
    <div className={cn("relative", className)}>
      <div
        className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="pointer-events-auto inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white/95 px-1 py-0.5 shadow-sm backdrop-blur">
          <button
            type="button"
            className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
            onClick={zoomOut}
            aria-label="Zoom out"
            title="Zoom out (− key)"
          >
            <Minus className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            className="min-w-[3.25rem] rounded-md px-1.5 py-1 text-center text-[11px] font-medium tabular-nums text-stone-700 transition-colors hover:bg-stone-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
            onClick={reset}
            title="Reset zoom (0 key)"
            aria-label={`Current zoom ${zoomPercent}%. Click to reset to 100%.`}
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
            onClick={zoomIn}
            aria-label="Zoom in"
            title="Zoom in (+ key)"
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
          <span className="mx-0.5 h-4 w-px bg-stone-200" aria-hidden />
          <button
            type="button"
            className="rounded-md p-1.5 text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
            onClick={reset}
            aria-label="Fit floor plan to view"
            title="Fit to view (0 key)"
          >
            <Maximize2 className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            className="rounded-md p-1.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60"
            onClick={reset}
            aria-label="Re-center floor plan"
            title="Re-center"
          >
            <RotateCcw className="size-3.5" aria-hidden />
          </button>
        </div>
        <div
          className="pointer-events-none hidden items-center gap-1.5 rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-stone-500 shadow-sm md:inline-flex"
          aria-hidden
        >
          <Move className="size-3" /> Drag to pan · Scroll to zoom
        </div>
      </div>

      <div
        ref={containerRef}
        className={cn(
          "relative w-full overflow-hidden rounded-lg border border-stone-200 bg-stone-50/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/60",
          isPanning ? "cursor-grabbing" : "cursor-grab",
        )}
        style={{ minHeight, height: minHeight }}
        role="application"
        aria-label="Floor plan. Drag to pan, scroll to zoom, arrow keys to pan, plus or minus to zoom."
        aria-describedby={hintId}
        tabIndex={0}
        onPointerDown={onPointerDownCapture}
        onPointerMove={onPointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onPointerLeave={endPan}
        onKeyDown={onKeyDown}
      >
        <span id={hintId} className="sr-only">
          {hint ??
            "Use mouse wheel to zoom, click and drag to pan. Arrow keys also pan; plus or minus keys zoom; 0 resets."}
        </span>
        <AvailabilityFloorPlanSvg
          layout={layout}
          unitLookup={unitLookup}
          selectedUnitId={selectedUnitId}
          onSelectUnitId={onSelectUnitId}
          onBackgroundClick={() => onSelectUnitId(null)}
          viewBox={viewBox}
          highlightedUnitIds={highlightedUnitIds ?? null}
        />
      </div>
    </div>
  );
}

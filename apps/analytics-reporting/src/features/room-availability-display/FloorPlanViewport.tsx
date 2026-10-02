import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Lock, LockOpen, Maximize2, Minus, Move, Plus } from "lucide-react";
import { cn } from "@repo/ui";
import type { FloorPlanRoom } from "./floor-plan-rooms";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 6;
const ZOOM_STEP = 1.2;
const WHEEL_SENSITIVITY = 0.0018;
const PAN_THRESHOLD = 10;

export type FloorPlanRect = { x: number; y: number; w: number; h: number };

type ViewState = { zoom: number; offsetX: number; offsetY: number };

type Props = {
  content: FloorPlanRect;
  rooms: FloorPlanRoom[];
  onSelect: (room: FloorPlanRoom) => void;
  className?: string;
  boardClassName?: string;
  toolbarClassName?: string;
  ariaLabel?: string;
  children: ReactNode;
  overlay?: ReactNode;
  /** Hide zoom/pan toolbar and drag hint. */
  showChrome?: boolean;
};

export function FloorPlanViewport({
  content: vb,
  rooms,
  onSelect,
  className,
  boardClassName,
  toolbarClassName,
  ariaLabel = "Floor plan. Drag to pan, scroll to zoom.",
  children,
  overlay,
  showChrome = true,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const roomByKeyRef = useRef(new Map(rooms.map((r) => [r.key, r])));
  roomByKeyRef.current = new Map(rooms.map((r) => [r.key, r]));
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const [isPanning, setIsPanning] = useState(false);
  const [isZoomLocked, setIsZoomLocked] = useState(true);
  const [view, setView] = useState<ViewState>({ zoom: 1, offsetX: vb.x, offsetY: vb.y });
  const panStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    startOffsetX: number;
    startOffsetY: number;
    pointerId: number;
    moved: boolean;
  } | null>(null);

  useEffect(() => {
    setView({ zoom: 1, offsetX: vb.x, offsetY: vb.y });
  }, [vb.x, vb.y, vb.w, vb.h]);

  const clampOffset = useCallback(
    (offsetX: number, offsetY: number, zoom: number) => {
      const vw = vb.w / zoom;
      const vh = vb.h / zoom;
      const slackX = Math.max(vb.w, vw) * 0.35;
      const slackY = Math.max(vb.h, vh) * 0.35;
      return {
        x: Math.max(vb.x - slackX, Math.min(vb.x + vb.w - vw + slackX, offsetX)),
        y: Math.max(vb.y - slackY, Math.min(vb.y + vb.h - vh + slackY, offsetY)),
      };
    },
    [vb],
  );

  const setZoomAroundContainerPoint = useCallback(
    (nextZoom: number, anchorClientX: number | null, anchorClientY: number | null) => {
      if (isZoomLocked) return;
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
        const prevVbW = vb.w / prev.zoom;
        const prevVbH = vb.h / prev.zoom;
        const scaleX = prevVbW / Math.max(1, rect.width);
        const scaleY = prevVbH / Math.max(1, rect.height);
        const worldX = prev.offsetX + cx * scaleX;
        const worldY = prev.offsetY + cy * scaleY;
        const newVbW = vb.w / z;
        const newVbH = vb.h / z;
        const nextOffset = clampOffset(
          worldX - cx * (newVbW / Math.max(1, rect.width)),
          worldY - cy * (newVbH / Math.max(1, rect.height)),
          z,
        );
        return { zoom: z, offsetX: nextOffset.x, offsetY: nextOffset.y };
      });
    },
    [clampOffset, isZoomLocked, vb],
  );

  const reset = useCallback(() => {
    setView({ zoom: 1, offsetX: vb.x, offsetY: vb.y });
  }, [vb.x, vb.y]);

  const zoomIn = useCallback(() => {
    if (isZoomLocked) return;
    setZoomAroundContainerPoint(view.zoom * ZOOM_STEP, null, null);
  }, [isZoomLocked, setZoomAroundContainerPoint, view.zoom]);

  const zoomOut = useCallback(() => {
    if (isZoomLocked) return;
    setZoomAroundContainerPoint(view.zoom / ZOOM_STEP, null, null);
  }, [isZoomLocked, setZoomAroundContainerPoint, view.zoom]);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (isZoomLocked) return;
      e.preventDefault();
      const factor = Math.exp(-e.deltaY * WHEEL_SENSITIVITY);
      setZoomAroundContainerPoint(view.zoom * factor, e.clientX, e.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [isZoomLocked, setZoomAroundContainerPoint, view.zoom]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.button !== 1) return;
      panStateRef.current = {
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOffsetX: view.offsetX,
        startOffsetY: view.offsetY,
        pointerId: e.pointerId,
        moved: false,
      };
    },
    [view.offsetX, view.offsetY],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const st = panStateRef.current;
      if (!st || st.pointerId !== e.pointerId) return;
      const el = containerRef.current;
      if (!el) return;
      const dxPx = e.clientX - st.startClientX;
      const dyPx = e.clientY - st.startClientY;
      if (!st.moved && Math.hypot(dxPx, dyPx) < PAN_THRESHOLD) return;
      if (!st.moved) {
        st.moved = true;
        setIsPanning(true);
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      const rect = el.getBoundingClientRect();
      const scaleX = vb.w / view.zoom / Math.max(1, rect.width);
      const scaleY = vb.h / view.zoom / Math.max(1, rect.height);
      const next = clampOffset(st.startOffsetX - dxPx * scaleX, st.startOffsetY - dyPx * scaleY, view.zoom);
      setView((prev) => ({ ...prev, offsetX: next.x, offsetY: next.y }));
    },
    [clampOffset, vb, view.zoom],
  );

  const endPan = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const st = panStateRef.current;
    if (!st || st.pointerId !== e.pointerId) return;
    const didPan = st.moved;
    panStateRef.current = null;
    setIsPanning(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (didPan) return;
    const key = roomKeyFromEventTarget(e.target);
    if (!key) return;
    const room = roomByKeyRef.current.get(key);
    if (room && !room.isFacility && (room.bookable || room.rentable)) {
      onSelectRef.current(room);
    }
  }, []);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const panAmount = 40 / view.zoom;
      if (e.key === "+" || e.key === "=") {
        if (!isZoomLocked) {
          e.preventDefault();
          zoomIn();
        }
      } else if (e.key === "-" || e.key === "_") {
        if (!isZoomLocked) {
          e.preventDefault();
          zoomOut();
        }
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
    [clampOffset, isZoomLocked, reset, view.zoom, zoomIn, zoomOut],
  );

  const zoomPercent = Math.round(view.zoom * 100);
  const viewBox = `${view.offsetX} ${view.offsetY} ${vb.w / view.zoom} ${vb.h / view.zoom}`;

  return (
    <div className={cn("relative h-full min-h-0 w-full", className)}>
      {showChrome ? (
      <div className="pointer-events-none absolute inset-x-2 top-2 z-10 flex items-center justify-between gap-2">
        <div
          className={cn(
            "pointer-events-auto inline-flex items-center gap-0.5 rounded-lg border border-border bg-background/95 px-0.5 py-0.5 shadow-sm",
            toolbarClassName,
          )}
        >
          {/* Lock Zoom Button (Only Lock Icon) */}
          <button
            type="button"
            className={cn(
              "rounded-md p-1.5 transition-colors",
              isZoomLocked
                ? "bg-primary/15 text-primary font-bold hover:bg-primary/20 shadow-2xs"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
            onClick={() => setIsZoomLocked((prev) => !prev)}
            aria-label={isZoomLocked ? "Unlock zoom" : "Lock zoom"}
            title={isZoomLocked ? "Zoom is locked (Click to unlock)" : "Lock zoom"}
            aria-pressed={isZoomLocked}
          >
            {isZoomLocked ? (
              <Lock className="size-3.5" aria-hidden />
            ) : (
              <LockOpen className="size-3.5" aria-hidden />
            )}
          </button>
          <div className="h-3.5 w-px bg-border/70 mx-0.5" />
          <button
            type="button"
            className={cn(
              "rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-opacity",
              isZoomLocked && "opacity-35 cursor-not-allowed hover:bg-transparent hover:text-muted-foreground",
            )}
            onClick={zoomOut}
            disabled={isZoomLocked}
            aria-label="Zoom out"
          >
            <Minus className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            className="min-w-[3rem] rounded-md px-1 py-1 text-center text-[11px] font-medium tabular-nums text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={reset}
            aria-label={`Current zoom ${zoomPercent}%. Click to fit.`}
          >
            {zoomPercent}%
          </button>
          <button
            type="button"
            className={cn(
              "rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-opacity",
              isZoomLocked && "opacity-35 cursor-not-allowed hover:bg-transparent hover:text-muted-foreground",
            )}
            onClick={zoomIn}
            disabled={isZoomLocked}
            aria-label="Zoom in"
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
          <button
            type="button"
            className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
            onClick={reset}
            aria-label="Fit floor plan to view"
          >
            <Maximize2 className="size-3.5" aria-hidden />
          </button>
        </div>
        <div className="pointer-events-none hidden items-center gap-1 rounded-md bg-background/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground md:inline-flex">
          <Move className="size-3" aria-hidden /> Drag to pan {isZoomLocked ? "· Zoom locked" : "· Scroll to zoom"}
        </div>
      </div>
      ) : null}

      <div
        ref={containerRef}
        className={cn(
          "h-full min-h-0 w-full overflow-hidden rounded-xl border border-border bg-muted/30 focus:outline-none",
          isPanning ? "cursor-grabbing" : "cursor-grab",
          boardClassName,
        )}
        role="application"
        tabIndex={0}
        aria-label={ariaLabel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPan}
        onPointerCancel={endPan}
        onKeyDown={onKeyDown}
      >
        <svg
          viewBox={viewBox}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label="Floor plan"
          className="block h-full w-full"
        >
          {children}
        </svg>
      </div>
      {overlay}
    </div>
  );
}

function roomKeyFromEventTarget(target: EventTarget | null): string | null {
  let node: Node | null = target instanceof Node ? target : null;
  while (node) {
    if (node instanceof Element) {
      const key = node.getAttribute("data-room-key");
      if (key) return key;
    }
    node = node.parentNode;
  }
  return null;
}

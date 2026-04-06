import type { BlockData } from "./floor-plan.types";

/** Normalize rotation degrees to [0, 360). */
export function normalizeRotationDeg(deg: number): number {
  let x = deg % 360;
  if (x < 0) x += 360;
  return x;
}

export interface MeterBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Axis-aligned bounds in meters (rotation ignored for overlap — MVP). */
export function getBlockBounds(b: BlockData): MeterBox {
  return {
    x: b.pos_x,
    y: b.pos_y,
    width: b.width_m,
    height: b.length_m,
  };
}

export function isOverlapping(blockA: BlockData, blockB: BlockData): boolean {
  if (blockA.group_id && blockA.group_id === blockB.group_id) return false;

  const a = getBlockBounds(blockA);
  const b = getBlockBounds(blockB);

  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}

export function validateNoOverlaps(
  blocks: BlockData[],
  target: BlockData,
): boolean {
  return !blocks.some(
    (b) => b.block_id !== target.block_id && isOverlapping(target, b),
  );
}

export function countOverlaps(blocks: BlockData[]): number {
  let n = 0;
  for (let i = 0; i < blocks.length; i++) {
    for (let j = i + 1; j < blocks.length; j++) {
      if (isOverlapping(blocks[i]!, blocks[j]!)) n += 1;
    }
  }
  return n;
}

export function snapMeters(v: number, gridSize: number): number {
  if (gridSize <= 0) return v;
  return Math.round(v / gridSize) * gridSize;
}

/** Max distance (meters) to snap dragged block edges/centers to other blocks or canvas. */
export const SNAP_TO_BLOCK_METERS = 0.25;

function bestSnapAdjustment(
  tent: number,
  targets: number[],
  snapM: number,
): number {
  let bestAdj = 0;
  let bestAbs = Infinity;
  for (const target of targets) {
    const adj = target - tent;
    const abs = Math.abs(adj);
    if (abs <= snapM && abs < bestAbs) {
      bestAbs = abs;
      bestAdj = adj;
    }
  }
  return bestAdj;
}

/**
 * Adjusts drag delta so the primary block's axis-aligned bounds snap to other
 * blocks (edges + centers) and canvas edges. Optionally snaps center to grid.
 * Uses unrotated bounds (same model as overlap checks).
 */
export function snapDragDeltaMeters(
  primary: BlockData,
  st: { x: number; y: number },
  rawDx: number,
  rawDy: number,
  others: BlockData[],
  canvasW: number,
  canvasH: number,
  opts: {
    snapMagnetM: number;
    snapGrid: boolean;
    gridSize: number;
  },
): { dx: number; dy: number } {
  const w = primary.width_m;
  const h = primary.length_m;
  let tentCx = st.x + rawDx;
  let tentCy = st.y + rawDy;

  const targetsX: number[] = [];
  const targetsY: number[] = [];

  for (const o of others) {
    const oL = o.pos_x;
    const oR = o.pos_x + o.width_m;
    const oT = o.pos_y;
    const oB = o.pos_y + o.length_m;
    const oCx = o.pos_x + o.width_m / 2;
    const oCy = o.pos_y + o.length_m / 2;

    targetsX.push(
      oR + w / 2,
      oL - w / 2,
      oL + w / 2,
      oR - w / 2,
      oCx,
    );
    targetsY.push(
      oB + h / 2,
      oT - h / 2,
      oT + h / 2,
      oB - h / 2,
      oCy,
    );
  }

  targetsX.push(w / 2, canvasW - w / 2);
  targetsY.push(h / 2, canvasH - h / 2);

  tentCx += bestSnapAdjustment(tentCx, targetsX, opts.snapMagnetM);
  tentCy += bestSnapAdjustment(tentCy, targetsY, opts.snapMagnetM);

  if (opts.snapGrid) {
    tentCx = snapMeters(tentCx, opts.gridSize);
    tentCy = snapMeters(tentCy, opts.gridSize);
  }

  tentCx = Math.max(w / 2, Math.min(canvasW - w / 2, tentCx));
  tentCy = Math.max(h / 2, Math.min(canvasH - h / 2, tentCy));

  return {
    dx: tentCx - st.x,
    dy: tentCy - st.y,
  };
}

export function clampBlockToCanvas(
  b: BlockData,
  canvasW: number,
  canvasH: number,
): BlockData {
  let { pos_x, pos_y, width_m, length_m } = b;
  width_m = Math.min(width_m, canvasW);
  length_m = Math.min(length_m, canvasH);
  pos_x = Math.max(0, Math.min(pos_x, canvasW - width_m));
  pos_y = Math.max(0, Math.min(pos_y, canvasH - length_m));
  return { ...b, pos_x, pos_y, width_m, length_m };
}

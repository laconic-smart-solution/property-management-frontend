import { createRandomId } from "@repo/utils";
import { DEFAULT_BLOCK_COLOR } from "./floor-plan.constants";
import { stringifyFloorLayout } from "./layout-json";
import type {
  BlockData,
  BlockUnitData,
  LayoutJSON,
  UnitStatus,
} from "./floor-plan.types";
import type { PrtyUnitTypeDto } from "@property-management/shared/types/prty-api.types";

const GRID_SIZE = 1;
const PADDING_M = 0.5;
const GAP_M = 0.5;
const MIN_CANVAS_W = 24;
const MIN_CANVAS_H = 18;
const MAX_COLS = 6;

export type AiLayoutUnitInput = {
  unitId?: number;
  code: string;
  name: string;
  unitTypeId: number;
  capacity: number;
  pricePerMinute?: number;
  pricePerMonth?: number;
  pricePerYear?: number;
  depositPricePerDay?: number;
  bookable: boolean;
  rentable: boolean;
  needApproval: boolean;
  facility: boolean;
  status: UnitStatus;
};

export type AiLayoutUnitOutput = {
  layout: string;
  totalAreaSqm: number;
};

export type AiLayoutFloorOutput = {
  layout: string;
  width: number;
  length: number;
  totalAreaSqm: number;
  units: AiLayoutUnitOutput[];
};

export type GenerateAiFloorLayoutOptions = {
  shuffle?: boolean;
  seed?: string;
};

function hashCode(value: string): number {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) {
    h = (h * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function shuffleWithSeed<T>(items: T[], seed: string): T[] {
  const arr = [...items];
  let s = hashCode(seed || "layout");
  for (let i = arr.length - 1; i > 0; i -= 1) {
    s = (s * 1103515245 + 12345) | 0;
    const j = Math.abs(s) % (i + 1);
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function layoutSeedForUnit(unit: AiLayoutUnitInput, seed: string): string {
  return `${seed}:${unit.code}:${unit.unitId ?? ""}`;
}

function snap(value: number): number {
  return Math.round(value * 2) / 2;
}

function blockSizeForUnit(
  unit: AiLayoutUnitInput,
  seed = "",
): { width_m: number; length_m: number } {
  const sizeSeed = hashCode(layoutSeedForUnit(unit, seed));
  const cap = Math.max(1, unit.capacity || 1);

  if (unit.facility) {
    return { width_m: 4 + (sizeSeed % 3) * 0.5, length_m: 4 + (sizeSeed % 2) * 0.5 };
  }
  if (cap >= 24) {
    return { width_m: 7 + (sizeSeed % 2), length_m: 5 + (sizeSeed % 2) * 0.5 };
  }
  if (cap >= 10) {
    return { width_m: 5 + (sizeSeed % 2) * 0.5, length_m: 4 + (sizeSeed % 2) * 0.5 };
  }
  if (cap >= 6) {
    return { width_m: 4, length_m: 3 + (sizeSeed % 2) * 0.5 };
  }
  if (cap >= 3) {
    return { width_m: 3.5, length_m: 2.5 + (sizeSeed % 2) * 0.5 };
  }
  if (cap >= 2) {
    return { width_m: 3, length_m: 2 };
  }
  return { width_m: 2 + (sizeSeed % 2) * 0.5, length_m: 1.5 + (sizeSeed % 2) * 0.5 };
}

function strokeColorForUnit(
  unit: AiLayoutUnitInput,
  unitTypesById: Map<number, PrtyUnitTypeDto>,
): string {
  const type = unitTypesById.get(unit.unitTypeId);
  const hex = type?.color?.trim();
  if (hex && /^#[0-9A-Fa-f]{6}$/.test(hex)) return hex;
  const palette = ["#6366F1", "#0D9488", "#8B5CF6", "#E7AE59", "#EC4899", "#A8A29E"];
  return palette[hashCode(unit.code) % palette.length] ?? DEFAULT_BLOCK_COLOR.stroke;
}

function toBlockUnitData(
  unit: AiLayoutUnitInput,
  unitTypesById: Map<number, PrtyUnitTypeDto>,
): BlockUnitData {
  const type = unitTypesById.get(unit.unitTypeId);
  return {
    code: unit.code,
    name: unit.name,
    unitTypeId: unit.unitTypeId,
    unitTypeName: type?.type,
    unitTypeColor: type?.color,
    capacity: Math.max(1, unit.capacity || 1),
    price_per_minute: Math.max(0, unit.pricePerMinute ?? 0),
    price_per_month: unit.pricePerMonth,
    price_per_year: unit.pricePerYear,
    deposit_price_per_day: unit.depositPricePerDay,
    bookable: unit.bookable,
    rentable: unit.rentable,
    is_facility: unit.facility,
    need_approval: unit.needApproval,
    status: unit.status,
  };
}

type PlacedUnit = {
  unit: AiLayoutUnitInput;
  blockId: string;
  pos_x: number;
  pos_y: number;
  width_m: number;
  length_m: number;
  color: string;
};

function placeUnitsOnGrid(units: AiLayoutUnitInput[], seed: string): PlacedUnit[] {
  if (units.length === 0) return [];

  const cols = Math.min(MAX_COLS, Math.max(1, Math.ceil(Math.sqrt(units.length))));
  const rows = Math.ceil(units.length / cols);
  const sizes = units.map((u) => blockSizeForUnit(u, seed));

  const colWidths = Array.from({ length: cols }, () => 0);
  const rowHeights = Array.from({ length: rows }, () => 0);

  for (let i = 0; i < units.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    colWidths[col] = Math.max(colWidths[col]!, sizes[i]!.width_m);
    rowHeights[row] = Math.max(rowHeights[row]!, sizes[i]!.length_m);
  }

  const placed: PlacedUnit[] = [];
  for (let i = 0; i < units.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const size = sizes[i]!;
    const cellW = colWidths[col]!;
    const cellH = rowHeights[row]!;

    let x = PADDING_M;
    for (let c = 0; c < col; c += 1) {
      x += colWidths[c]! + GAP_M;
    }
    x += (cellW - size.width_m) / 2;

    let y = PADDING_M;
    for (let r = 0; r < row; r += 1) {
      y += rowHeights[r]! + GAP_M;
    }
    y += (cellH - size.length_m) / 2;

    placed.push({
      unit: units[i]!,
      blockId: createRandomId(),
      pos_x: snap(x),
      pos_y: snap(y),
      width_m: snap(size.width_m),
      length_m: snap(size.length_m),
      color: "#e7e5e4",
    });
  }

  return placed;
}

function canvasSizeFromPlaced(placed: PlacedUnit[]): { width_m: number; length_m: number } {
  if (placed.length === 0) {
    return { width_m: MIN_CANVAS_W, length_m: MIN_CANVAS_H };
  }
  let maxX = 0;
  let maxY = 0;
  for (const p of placed) {
    maxX = Math.max(maxX, p.pos_x + p.width_m);
    maxY = Math.max(maxY, p.pos_y + p.length_m);
  }
  return {
    width_m: Math.max(MIN_CANVAS_W, snap(maxX + PADDING_M)),
    length_m: Math.max(MIN_CANVAS_H, snap(maxY + PADDING_M)),
  };
}

type UnitPayloadBlock = {
  block_id: string;
  pos_x: number;
  pos_y: number;
  width_m: number;
  length_m: number;
  rotation: number;
  parent_block_id: string | null;
  attach_edge: string | null;
  attach_offset: number | null;
};

function unitGeometryBlock(p: PlacedUnit): UnitPayloadBlock {
  return {
    block_id: p.blockId,
    pos_x: p.pos_x,
    pos_y: p.pos_y,
    width_m: p.width_m,
    length_m: p.length_m,
    rotation: 0,
    parent_block_id: null,
    attach_edge: null,
    attach_offset: null,
  };
}

export function generateAiFloorLayout(
  units: AiLayoutUnitInput[],
  unitTypes: PrtyUnitTypeDto[] = [],
  options: GenerateAiFloorLayoutOptions = {},
): AiLayoutFloorOutput {
  const seed =
    options.seed ??
    (units.map((u) => u.code).sort().join("|") || String(Date.now()));

  const ordered = options.shuffle ? shuffleWithSeed(units, seed) : units;

  const unitTypesById = new Map(
    unitTypes.filter((t) => t.id != null).map((t) => [t.id as number, t]),
  );

  const placed = placeUnitsOnGrid(ordered, seed).map((p) => ({
    ...p,
    color: strokeColorForUnit(p.unit, unitTypesById),
  }));

  const canvas = canvasSizeFromPlaced(placed);
  const blocks: BlockData[] = placed.map((p) => ({
    block_id: p.blockId,
    unit_id: p.unit.unitId != null ? String(p.unit.unitId) : null,
    pos_x: p.pos_x,
    pos_y: p.pos_y,
    width_m: p.width_m,
    length_m: p.length_m,
    rotation: 0,
    color: p.color,
    unit_data: toBlockUnitData(p.unit, unitTypesById),
    group_id: p.blockId,
    parent_block_id: null,
    attach_edge: null,
    attach_offset: null,
  }));

  const layout: LayoutJSON = {
    canvas: {
      width_m: canvas.width_m,
      height_m: canvas.length_m,
      grid_size: GRID_SIZE,
    },
    blocks,
  };

  const floorArea = placed.reduce((sum, p) => sum + p.width_m * p.length_m, 0);

  return {
    layout: stringifyFloorLayout(layout),
    width: canvas.width_m,
    length: canvas.length_m,
    totalAreaSqm: Math.round(floorArea * 100) / 100,
    units: placed.map((p) => {
      const area = Math.round(p.width_m * p.length_m * 100) / 100;
      return {
        layout: JSON.stringify({ blocks: [unitGeometryBlock(p)] }),
        totalAreaSqm: area,
      };
    }),
  };
}

import type { BlockUnitData, LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";

export const PIXELS_PER_METER = 30;

export type UnitTypeFilter = "ALL" | string;
export type UnitTypeStyle = { fill: string; stroke: string; text: string };

const FALLBACK_PALETTE: UnitTypeStyle[] = [
  { fill: "#FDF6EB", stroke: "#E7AE59", text: "#8B6520" },
  { fill: "#EEF2FF", stroke: "#6366F1", text: "#3730A3" },
  { fill: "#F5F3FF", stroke: "#8B5CF6", text: "#5B21B6" },
  { fill: "#F0FDFA", stroke: "#0D9488", text: "#115E59" },
  { fill: "#FDF2F8", stroke: "#EC4899", text: "#9D174D" },
  { fill: "#F5F5F4", stroke: "#A8A29E", text: "#44403C" },
];

function normalizeHexColor(raw: string | undefined): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (/^#[0-9A-Fa-f]{6}$/.test(value)) return value;
  return null;
}

function fallbackStyle(seed: string): UnitTypeStyle {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash << 5) - hash + seed.charCodeAt(i);
    hash |= 0;
  }
  const idx = Math.abs(hash) % FALLBACK_PALETTE.length;
  return FALLBACK_PALETTE[idx] ?? FALLBACK_PALETTE[0]!;
}

function prettyLabel(raw: string): string {
  return raw
    .trim()
    .replaceAll("_", " ")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function unitTypeKey(unitData: BlockUnitData | null | undefined): string | null {
  if (!unitData) return null;
  if (unitData.unitTypeId != null) return `id:${unitData.unitTypeId}`;
  if (unitData.type) return `legacy:${unitData.type}`;
  return null;
}

export function unitTypeLabel(unitData: BlockUnitData | null | undefined): string {
  if (!unitData) return "Space";
  if (unitData.unitTypeName?.trim()) return unitData.unitTypeName.trim();
  if (unitData.type) return prettyLabel(unitData.type);
  if (unitData.unitTypeId != null) return `Type #${unitData.unitTypeId}`;
  return "Space";
}

export function unitTypeStyle(unitData: BlockUnitData | null | undefined): UnitTypeStyle {
  if (!unitData) return FALLBACK_PALETTE[5]!;
  const color = normalizeHexColor(unitData.unitTypeColor);
  if (color) {
    return {
      fill: `${color}1A`,
      stroke: color,
      text: color,
    };
  }
  return fallbackStyle(unitTypeLabel(unitData));
}

export function floorTypeFilters(layout: LayoutJSON): Array<{
  value: UnitTypeFilter;
  label: string;
}> {
  const byKey = new Map<string, string>();
  for (const block of layout.blocks) {
    const key = unitTypeKey(block.unit_data);
    if (!key) continue;
    if (!byKey.has(key)) byKey.set(key, unitTypeLabel(block.unit_data));
  }

  return [
    { value: "ALL", label: "All spaces" },
    ...[...byKey.entries()]
      .sort((a, b) => a[1].localeCompare(b[1]))
      .map(([value, label]) => ({ value, label })),
  ];
}

export const STATUS_COLORS = {
  available: {
    dot: "#0D9488",
    bg: "#F0FDFA",
    text: "#115E59",
    label: "Available",
  },
  limited: {
    dot: "#F97316",
    bg: "#FFF7ED",
    text: "#9A3412",
    label: "Limited slots",
  },
  booked: {
    dot: "#DC2626",
    bg: "#FEF2F2",
    text: "#991B1B",
    label: "Booked",
  },
  maintenance: {
    dot: "#78716C",
    bg: "#F5F5F4",
    text: "#44403C",
    label: "Unavailable",
  },
} as const;

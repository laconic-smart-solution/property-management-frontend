import type {
  BlockData,
  BlockUnitData,
  LayoutJSON,
} from "@property-management/features/floor-plan/floor-plan.types";

/** Groups blocks that belong to the same unit (composite shapes). */
export function groupKey(block: BlockData): string {
  return block.group_id ?? block.block_id;
}

export function clusterBlocksByUnit(layout: LayoutJSON): Map<string, BlockData[]> {
  const m = new Map<string, BlockData[]>();
  for (const b of layout.blocks) {
    const k = groupKey(b);
    if (!m.has(k)) m.set(k, []);
    m.get(k)!.push(b);
  }
  return m;
}

/** Canonical unit id for availability lookup: prefer unit_id on any block in cluster. */
export function clusterUnitId(blocks: BlockData[]): string | null {
  for (const b of blocks) {
    if (b.unit_id) return b.unit_id;
  }
  const ud = blocks[0]?.unit_data;
  if (ud) return `code:${ud.code}`;
  return null;
}

type LegacyBlockUnitFields = {
  booking_mode?: "bookable" | "rentable";
  is_bookable?: boolean;
  is_reservable?: boolean;
};

/** Whether layout `unit_data` is offered for hourly booking or rent (incl. legacy JSON). */
export function layoutUnitIsOffered(ud: BlockUnitData): boolean {
  if (ud.bookable || ud.rentable) return true;
  const raw = ud as BlockUnitData & LegacyBlockUnitFields;
  if (raw.booking_mode === "bookable" || raw.booking_mode === "rentable") return true;
  if (typeof raw.is_bookable !== "boolean" && typeof raw.is_reservable !== "boolean") {
    return false;
  }
  return raw.is_bookable !== false && raw.is_reservable !== false;
}

export function isBookableCluster(blocks: BlockData[]): boolean {
  const ud = blocks[0]?.unit_data;
  if (!ud) return false;
  return layoutUnitIsOffered(ud);
}

export function isStructuralBlock(block: BlockData): boolean {
  return block.unit_data === null;
}

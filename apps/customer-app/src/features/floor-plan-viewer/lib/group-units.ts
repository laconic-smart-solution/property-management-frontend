import type { BlockData, LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";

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

export function isBookableCluster(blocks: BlockData[]): boolean {
  const ud = blocks[0]?.unit_data;
  if (!ud) return false;
  if (ud.booking_mode === "bookable" || ud.booking_mode === "rentable") return true;
  const raw = ud as unknown as { is_bookable?: boolean; is_reservable?: boolean };
  return raw.is_bookable !== false && raw.is_reservable !== false;
}

export function isStructuralBlock(block: BlockData): boolean {
  return block.unit_data === null;
}

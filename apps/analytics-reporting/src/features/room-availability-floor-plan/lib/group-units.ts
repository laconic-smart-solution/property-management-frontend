import type { BlockData, LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";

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

export function clusterUnitId(blocks: BlockData[]): string | null {
  for (const b of blocks) {
    if (b.unit_id) return b.unit_id;
  }
  const ud = blocks[0]?.unit_data;
  if (ud) return `code:${ud.code}`;
  return null;
}

export function isStructuralBlock(block: BlockData): boolean {
  return block.unit_data === null;
}

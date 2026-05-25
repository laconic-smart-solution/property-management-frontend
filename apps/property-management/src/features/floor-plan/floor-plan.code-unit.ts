import type { BlockData, BlockUnitData } from "./floor-plan.types";

/** Numeric server unit id from block linkage; ignores local placeholders. */
export function parseServerUnitId(unitId: string | null): number | undefined {
  if (!unitId || unitId.startsWith("local-")) return undefined;
  const n = Number(unitId);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * Stable key: shared trimmed code links blocks as one unit; empty code → each block is its own unit.
 */
export function unitCodeGroupKey(b: BlockData): string {
  const c = b.unit_data?.code?.trim();
  if (c) return `code:${c}`;
  return `single:${b.block_id}`;
}

export function blocksInSameCodeUnit(
  selected: BlockData,
  all: BlockData[],
): BlockData[] {
  const key = unitCodeGroupKey(selected);
  return all.filter((b) => unitCodeGroupKey(b) === key);
}

function emptyUnitData(): BlockUnitData {
  return {
    code: "",
    name: "",
    unitTypeId: null,
    capacity: 1,
    price_per_minute: 0,
    promo_price_per_minute: 0,
    available_from_time: "",
    available_to_time: "",
    bookable: true,
    rentable: false,
    is_facility: false,
    need_approval: true,
    status: "AVAILABLE",
  };
}

/** Same non-empty code → shared `group_id` (for drag); empty code → own group. */
export function normalizeSameCodeGroups(blocks: BlockData[]): BlockData[] {
  const byCode = new Map<string, BlockData[]>();
  for (const b of blocks) {
    const c = b.unit_data?.code?.trim();
    if (!c) continue;
    if (!byCode.has(c)) byCode.set(c, []);
    byCode.get(c)!.push(b);
  }

  const groupIdByBlock = new Map<string, string>();
  for (const [, arr] of byCode) {
    const leader = [...arr].sort((a, x) =>
      a.block_id.localeCompare(x.block_id),
    )[0]!;
    const gid = leader.block_id;
    for (const b of arr) {
      groupIdByBlock.set(b.block_id, gid);
    }
  }

  return blocks.map((b) => {
    const c = b.unit_data?.code?.trim();
    if (!c) {
      return { ...b, group_id: b.block_id };
    }
    const gid = groupIdByBlock.get(b.block_id) ?? b.block_id;
    return { ...b, group_id: gid };
  });
}

/**
 * For 2+ blocks sharing a code, align `unit_data` to one canonical row (prefer a saved server unit).
 */
export function syncUnitDataForSameCode(blocks: BlockData[]): BlockData[] {
  const byCode = new Map<string, BlockData[]>();
  for (const b of blocks) {
    const c = b.unit_data?.code?.trim();
    if (!c) continue;
    if (!byCode.has(c)) byCode.set(c, []);
    byCode.get(c)!.push(b);
  }

  const patchByBlock = new Map<string, BlockUnitData>();

  for (const [code, arr] of byCode) {
    if (arr.length < 2) continue;
    const canonical = [...arr].sort((a, b) => {
      const sa = parseServerUnitId(a.unit_id) != null ? 1 : 0;
      const sb = parseServerUnitId(b.unit_id) != null ? 1 : 0;
      if (sb !== sa) return sb - sa;
      return a.block_id.localeCompare(b.block_id);
    })[0]!;
    const u = canonical.unit_data ?? emptyUnitData();
    const merged: BlockUnitData = { ...u, code };
    for (const b of arr) {
      patchByBlock.set(b.block_id, merged);
    }
  }

  if (patchByBlock.size === 0) return blocks;

  return blocks.map((b) => {
    const p = patchByBlock.get(b.block_id);
    if (!p) return b;
    return { ...b, unit_data: p };
  });
}

export function reconcileCodeUnits(blocks: BlockData[]): BlockData[] {
  return syncUnitDataForSameCode(normalizeSameCodeGroups(blocks));
}

import type { AvailabilityUnitDto } from "@analytics-reporting/shared/types/prty-availability-api.types";

/** Map layout cluster keys → availability row (by numeric id and unit code). */
export function buildAvailabilityUnitLookup(
  units: AvailabilityUnitDto[],
): Map<string, AvailabilityUnitDto> {
  const m = new Map<string, AvailabilityUnitDto>();
  for (const u of units) {
    m.set(String(u.unitId), u);
    if (u.code?.trim()) {
      const code = u.code.trim();
      m.set(`code:${code}`, u);
      m.set(code, u);
    }
  }
  return m;
}

export function resolveUnitFromClusterKey(
  clusterKey: string | null,
  lookup: Map<string, AvailabilityUnitDto>,
): AvailabilityUnitDto | undefined {
  if (!clusterKey) return undefined;
  return lookup.get(clusterKey);
}

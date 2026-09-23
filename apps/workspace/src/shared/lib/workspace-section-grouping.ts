import type { WorkspacePermission } from "@workspace/shared/types/workspace-api.types";

/** `dashboard.booking_pending_approval` -> "booking" section (generic over any id union). */
export function sectionIdForCode<TId extends string>(
  code: string,
  prefixMap: Record<string, TId>,
  fallback: TId,
): TId {
  const withoutNamespace = code.startsWith("dashboard.") ? code.slice("dashboard.".length) : code;
  const domain = withoutNamespace.split("_")[0] ?? "";
  return prefixMap[domain] ?? fallback;
}

export function groupBySectionId<TId extends string, TEntry extends { permission: WorkspacePermission }>(
  entries: TEntry[],
  prefixMap: Record<string, TId>,
  fallback: TId,
): Map<TId, TEntry[]> {
  const grouped = new Map<TId, TEntry[]>();
  for (const entry of entries) {
    const sectionId = sectionIdForCode(entry.permission.code, prefixMap, fallback);
    const bucket = grouped.get(sectionId);
    if (bucket) bucket.push(entry);
    else grouped.set(sectionId, [entry]);
  }
  return grouped;
}

/** Route param `:leaseId` is the TNNT lease contract numeric id. */
export function parseLeaseContractRouteId(leaseId: string | undefined): number | undefined {
  if (leaseId == null || !String(leaseId).trim()) return undefined;
  const n = Number(leaseId);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : undefined;
}

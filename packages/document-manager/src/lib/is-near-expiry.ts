const NEAR_MS = 30 * 24 * 60 * 60 * 1000;

export function isNearExpiry(iso: string | null | undefined): boolean {
  if (!iso) return false;
  const end = new Date(iso).getTime();
  if (Number.isNaN(end)) return false;
  const now = Date.now();
  if (end <= now) return true;
  return end - now <= NEAR_MS;
}

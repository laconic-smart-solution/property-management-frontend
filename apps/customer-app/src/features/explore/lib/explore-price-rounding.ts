/**
 * Customer explore / booking uses whole-baht hourly display and totals so
 * legacy 2dp per-minute rates (e.g. 8.33) match admin (500/hr, not 499.8).
 */

export function exploreListedHourlyThb(pricePerMinute: number | null | undefined): number {
  if (pricePerMinute == null || !Number.isFinite(pricePerMinute) || pricePerMinute <= 0) {
    return 0;
  }
  return Math.round(pricePerMinute * 60);
}

export function exploreBookingTotalThb(
  pricePerMinute: number | null | undefined,
  durationMinutes: number,
): number {
  if (durationMinutes <= 0) return 0;
  return Math.round((pricePerMinute ?? 0) * durationMinutes);
}

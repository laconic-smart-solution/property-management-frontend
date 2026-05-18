/**
 * Customer explore / booking uses whole-baht hourly display and totals so
 * legacy 2dp per-minute rates (e.g. 8.33) match admin (500/hr, not 499.8).
 *
 * Listed rates and booking totals are treated as **VAT-inclusive** (typical consumer
 * pricing). Use {@link exploreBookingTaxableAmountBeforeVatThb} and
 * {@link exploreBookingVatFromInclusiveThb} to show a 7% VAT breakdown.
 */

/** VAT rate shown in booking summaries (inclusive price model). */
export const EXPLORE_BOOKING_VAT_PERCENT = 7;

export function exploreListedHourlyThb(pricePerMinute: number | null | undefined): number {
  if (pricePerMinute == null || !Number.isFinite(pricePerMinute) || pricePerMinute <= 0) {
    return 0;
  }
  return Math.round(pricePerMinute * 60);
}

/** Payable total for the selected duration, whole THB, VAT-inclusive. */
export function exploreBookingTotalThb(
  pricePerMinute: number | null | undefined,
  durationMinutes: number,
): number {
  if (durationMinutes <= 0) return 0;
  return Math.round((pricePerMinute ?? 0) * durationMinutes);
}

/**
 * Approximate taxable amount before VAT from a VAT-inclusive whole-baht total
 * ({@code round(inclusive / (1 + rate/100))}).
 */
export function exploreBookingTaxableAmountBeforeVatThb(inclusiveThb: number): number {
  if (inclusiveThb <= 0) return 0;
  const divisor = 1 + EXPLORE_BOOKING_VAT_PERCENT / 100;
  return Math.round(inclusiveThb / divisor);
}

/** VAT portion implied by a VAT-inclusive total: {@code inclusive - beforeVat}. */
export function exploreBookingVatFromInclusiveThb(inclusiveThb: number): number {
  if (inclusiveThb <= 0) return 0;
  return inclusiveThb - exploreBookingTaxableAmountBeforeVatThb(inclusiveThb);
}

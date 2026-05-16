/** Inclusive hold days: same rule as lily-backend HoldingDepositServiceImpl. */
export function inclusiveHoldDays(startIso: string, endIso: string): number | null {
  const start = startIso.trim();
  const end = endIso.trim();
  if (!start || !end) return null;

  const startDate = new Date(`${start}T12:00:00`);
  const endDate = new Date(`${end}T12:00:00`);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
    return null;
  }
  if (endDate < startDate) return null;

  const msPerDay = 86_400_000;
  const days = Math.round((endDate.getTime() - startDate.getTime()) / msPerDay) + 1;
  return days > 0 ? days : null;
}

export function depositAmountFromUnitRate(
  depositPricePerDay: number | undefined,
  startIso: string,
  endIso: string,
): number | null {
  if (
    depositPricePerDay == null ||
    !Number.isFinite(depositPricePerDay) ||
    depositPricePerDay <= 0
  ) {
    return null;
  }
  const days = inclusiveHoldDays(startIso, endIso);
  if (days == null) return null;
  return Math.round(depositPricePerDay * days * 100) / 100;
}

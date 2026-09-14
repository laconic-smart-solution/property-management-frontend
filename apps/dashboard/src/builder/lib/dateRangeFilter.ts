// Shared by any widget with a Weekly/Monthly/Yearly/Custom date filter
// (Booking Volume, Revenue Trend, ...). Weekly/Monthly/Yearly pull from a
// widget-specific pre-bucketed mock dataset; "Custom" has no fixed bucket
// shape for an arbitrary picked range, so its series is synthesized here
// instead — deterministically (seeded by date), so the chart doesn't
// re-randomize on every render.
export type RangeFilter = "weekly" | "monthly" | "yearly" | "custom";

export const MAX_CUSTOM_DAYS = 31;

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function defaultCustomRange(): { from: string; to: string } {
  const to = new Date();
  const from = new Date(to);
  from.setDate(from.getDate() - 6);
  return { from: toISODate(from), to: toISODate(to) };
}

function seededValue(dateKey: string, min: number, max: number): number {
  let hash = 0;
  for (let i = 0; i < dateKey.length; i += 1) hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  return min + (hash % (max - min + 1));
}

/** One synthesized point per day in [from, to], capped at MAX_CUSTOM_DAYS, value in [min, max]. */
export function customDailySeries(
  from: string,
  to: string,
  min: number,
  max: number,
): { label: string; value: number }[] {
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) return [];

  const days: { label: string; value: number }[] = [];
  const cursor = new Date(start);
  while (cursor <= end && days.length < MAX_CUSTOM_DAYS) {
    const key = toISODate(cursor);
    days.push({ label: cursor.toLocaleDateString(undefined, { month: "short", day: "numeric" }), value: seededValue(key, min, max) });
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

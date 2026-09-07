export type DashboardDatePreset = "today" | "weekly" | "monthly" | "yearly" | "custom";

export type DashboardDateRange = {
  preset: DashboardDatePreset;
  /** yyyy-mm-dd (native `<input type="date">` value format), inclusive. */
  from: string;
  to: string;
};

export const DASHBOARD_DATE_PRESET_OPTIONS: { value: DashboardDatePreset; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "custom", label: "Custom" },
];

/** Local-date formatting — `.toISOString()` converts to UTC first, which
 * shifts the date by a day in any timezone ahead of UTC. */
function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Computes [from, to] for every preset except "custom", which the caller owns. */
export function computePresetRange(
  preset: Exclude<DashboardDatePreset, "custom">,
  today: Date = new Date(),
): { from: string; to: string } {
  const to = toDateInputValue(today);

  if (preset === "today") {
    return { from: to, to };
  }
  if (preset === "weekly") {
    const from = new Date(today);
    from.setDate(from.getDate() - 6);
    return { from: toDateInputValue(from), to };
  }
  if (preset === "monthly") {
    const from = new Date(today.getFullYear(), today.getMonth(), 1);
    return { from: toDateInputValue(from), to };
  }
  // yearly
  const from = new Date(today.getFullYear(), 0, 1);
  return { from: toDateInputValue(from), to };
}

export function buildDashboardDateRange(preset: DashboardDatePreset): DashboardDateRange {
  if (preset === "custom") {
    const { from, to } = computePresetRange("monthly");
    return { preset, from, to };
  }
  return { preset, ...computePresetRange(preset) };
}

/** `new Date("yyyy-mm-dd")` parses as UTC and can shift a day in negative-offset
 * timezones — parse the parts and build a local date instead. */
function parseDateInputValue(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

/** Inclusive day count of the range — used to scale mock data by how wide a
 * window the user picked (e.g. "Yearly" should plausibly show more activity
 * than "Today"), until real backend filtering replaces the mock. */
export function daysInDashboardRange(range: DashboardDateRange): number {
  const from = parseDateInputValue(range.from);
  const to = parseDateInputValue(range.to);
  const diffDays = Math.round((to.getTime() - from.getTime()) / 86_400_000) + 1;
  return Math.max(1, diffDays);
}

export function formatDateRangeLabel(range: DashboardDateRange): string {
  const formatter = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" });
  const from = parseDateInputValue(range.from);
  const to = parseDateInputValue(range.to);
  if (range.from === range.to) return formatter.format(from);
  return `${formatter.format(from)} – ${formatter.format(to)}`;
}

function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

export type DashboardSeriesBucket = { label: string; start: Date };

/**
 * Time-axis buckets for trend charts, sized to the selected from/to window
 * so a "Today" filter doesn't still plot six calendar months (and yearly
 * doesn't still plot seven days).
 */
export function buildChartSeriesBuckets(range: DashboardDateRange): DashboardSeriesBucket[] {
  const from = parseDateInputValue(range.from);
  const to = parseDateInputValue(range.to);
  const days = daysInDashboardRange(range);

  if (days <= 1) {
    return Array.from({ length: 8 }, (_, i) => {
      const hour = i * 3;
      const start = new Date(from);
      start.setHours(hour, 0, 0, 0);
      const hour12 = hour % 12 === 0 ? 12 : hour % 12;
      const suffix = hour < 12 ? "am" : "pm";
      return { label: `${hour12}${suffix}`, start };
    });
  }

  if (days <= 14) {
    const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short" });
    const monthDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
    const useWeekday = days <= 7;
    const buckets: DashboardSeriesBucket[] = [];
    for (let cursor = new Date(from); cursor.getTime() <= to.getTime(); cursor = addDays(cursor, 1)) {
      buckets.push({
        label: useWeekday ? weekday.format(cursor) : monthDay.format(cursor),
        start: new Date(cursor),
      });
    }
    return buckets;
  }

  if (days <= 62) {
    const monthDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });
    const buckets: DashboardSeriesBucket[] = [];
    for (let cursor = new Date(from); cursor.getTime() <= to.getTime(); ) {
      const weekEnd = addDays(cursor, 6);
      const end = weekEnd.getTime() > to.getTime() ? to : weekEnd;
      buckets.push({ label: monthDay.format(cursor), start: new Date(cursor) });
      cursor = addDays(end, 1);
    }
    return buckets;
  }

  const monthFmt = new Intl.DateTimeFormat(undefined, { month: "short" });
  const monthYearFmt = new Intl.DateTimeFormat(undefined, { month: "short", year: "2-digit" });
  const spansYears = from.getFullYear() !== to.getFullYear();
  const buckets: DashboardSeriesBucket[] = [];
  let cursor = new Date(from.getFullYear(), from.getMonth(), 1);
  const lastMonth = new Date(to.getFullYear(), to.getMonth(), 1);
  while (cursor.getTime() <= lastMonth.getTime()) {
    buckets.push({
      label: spansYears ? monthYearFmt.format(cursor) : monthFmt.format(cursor),
      start: new Date(cursor),
    });
    cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
  }
  return buckets;
}

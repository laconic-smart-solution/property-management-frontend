import { DATE_PRESETS } from "./analytics.constants";

/** YYYY-MM-DD in the user's local calendar (for `<input type="date">`). */
export function toLocalInputDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function startOfLocalDay(reference: Date): Date {
  return new Date(reference.getFullYear(), reference.getMonth(), reference.getDate());
}

/**
 * Maps a preset label to an inclusive [startDate, endDate] range using the local calendar.
 * End is always the start of "today" in local time; start is derived from the preset.
 */
export function getAnalyticsPresetRange(
  preset: (typeof DATE_PRESETS)[number] | string,
  reference: Date = new Date(),
): { startDate: string; endDate: string } {
  const end = startOfLocalDay(reference);
  const start = new Date(end);

  switch (preset) {
    case "Today":
      break;
    case "7 days":
      start.setDate(start.getDate() - 6);
      break;
    case "30 days":
      start.setDate(start.getDate() - 29);
      break;
    case "3 months":
      start.setMonth(start.getMonth() - 3);
      break;
    case "12 months":
      start.setFullYear(start.getFullYear() - 1);
      break;
    default:
      break;
  }

  return {
    startDate: toLocalInputDate(start),
    endDate: toLocalInputDate(end),
  };
}

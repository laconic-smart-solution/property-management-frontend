import type { TimeSlot } from "../types";

const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21] as const;

/** Build hourly slots; `unavailableTimes` are "HH:00" 24h strings. */
export function buildDaySlots(unavailableTimes: string[] = []): TimeSlot[] {
  return HOURS.map((h) => {
    const time = `${String(h).padStart(2, "0")}:00`;
    return { time, available: !unavailableTimes.includes(time) };
  });
}

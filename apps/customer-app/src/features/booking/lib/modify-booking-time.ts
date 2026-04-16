/** Minute / HH:mm helpers — aligned with SpaceDetailPage time range + slot generation. */

export function toMinutes(value: string | undefined): number | null {
  if (!value) return null;
  const [h, m] = value.split(":");
  const hours = Number(h);
  const minutes = Number(m);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  return hours * 60 + minutes;
}

export function toHm(mins: number): string {
  const safe = Math.max(0, Math.min(mins, 23 * 60 + 59));
  const h = String(Math.floor(safe / 60)).padStart(2, "0");
  const m = String(safe % 60).padStart(2, "0");
  return `${h}:${m}`;
}

export function toAmPm(mins: number): string {
  const safe = Math.max(0, Math.min(mins, 23 * 60 + 59));
  const h24 = Math.floor(safe / 60);
  const minute = safe % 60;
  const isPm = h24 >= 12;
  let h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  const mm = String(minute).padStart(2, "0");
  return `${h12}:${mm} ${isPm ? "PM" : "AM"}`;
}

const ISO_DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export function parseLocalIsoDate(value: string): Date | null {
  const v = value.trim();
  if (!ISO_DATE_FORMAT.test(v)) return null;
  const [y, mo, d] = v.split("-").map(Number);
  const date = new Date(y, mo - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

/** Calendar lower bound: allow original booking day even if in the past; otherwise not before today. */
export function minSelectableModifyDate(originalBookingDate: string): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const orig = parseLocalIsoDate(originalBookingDate);
  if (!orig) return today;
  orig.setHours(0, 0, 0, 0);
  return orig < today ? orig : today;
}

/** Validates YYYY-MM-DD; if the value differs from the original booking date, it must be today or later. */
export function validateModifyBookingDateField(originalBookingDate: string) {
  return (value: unknown): true | string => {
    const raw = typeof value === "string" ? value.trim() : "";
    if (!raw) return "Enter a booking date";
    if (!ISO_DATE_FORMAT.test(raw)) return "Use format YYYY-MM-DD";
    const parsed = parseLocalIsoDate(raw);
    if (!parsed) return "Invalid date";
    if (raw === originalBookingDate.trim().slice(0, 10)) return true;
    const min = new Date();
    min.setHours(0, 0, 0, 0);
    const day = new Date(parsed);
    day.setHours(0, 0, 0, 0);
    if (day < min) return "Date must be today or later";
    return true;
  };
}

/** Same slot list as SpaceDetailPage `submitBooking` (end exclusive). */
export function slotsFromTimeRange(
  startMinutes: number,
  endMinutes: number,
  minDurationMinutes: number,
): string[] {
  const slots: string[] = [];
  for (let cursor = startMinutes; cursor < endMinutes; cursor += minDurationMinutes) {
    slots.push(toHm(cursor));
  }
  return slots;
}

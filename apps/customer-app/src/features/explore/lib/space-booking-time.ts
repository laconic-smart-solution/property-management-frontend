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

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} hr${h > 1 ? "s" : ""}`;
  return `${h} hr${h > 1 ? "s" : ""} ${m} min`;
}

export function formatMinBookingLabel(hours: number | undefined): string {
  const normalized = hours != null && Number.isFinite(hours) && hours > 0 ? hours : 1;
  if (normalized < 1) {
    return `${Math.round(normalized * 60)} min`;
  }
  if (Number.isInteger(normalized)) {
    return `${normalized}h`;
  }
  return `${normalized.toFixed(2).replace(/\.?0+$/, "")}h`;
}

export function snapStartToGrid(
  minutes: number,
  windowStart: number,
  windowEnd: number,
  step: number,
): number {
  const hi = windowEnd - step;
  const clamped = Math.max(windowStart, Math.min(minutes, hi));
  const steps = Math.round((clamped - windowStart) / step);
  return Math.max(windowStart, Math.min(windowStart + steps * step, hi));
}

export function snapEndToGrid(
  minutes: number,
  start: number,
  windowEnd: number,
  step: number,
): number {
  const lo = start + step;
  const clamped = Math.max(lo, Math.min(minutes, windowEnd));
  const steps = Math.round((clamped - start) / step);
  return Math.max(lo, Math.min(start + steps * step, windowEnd));
}

export function isoToLocalDate(iso: string): Date | undefined {
  const raw = iso.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return undefined;
  const [y, mo, d] = raw.split("-").map(Number);
  const date = new Date(y, mo - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d
  ) {
    return undefined;
  }
  return date;
}

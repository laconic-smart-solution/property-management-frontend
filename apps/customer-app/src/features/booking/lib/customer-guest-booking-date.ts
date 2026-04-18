const ISO_DATE_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

export function startOfLocalDay(d: Date): Date {
  const x = new Date(d.getTime());
  x.setHours(0, 0, 0, 0);
  return x;
}

/** First calendar day guests may book (local tomorrow at 00:00). */
export function minBookableGuestDay(): Date {
  const t = startOfLocalDay(new Date());
  t.setDate(t.getDate() + 1);
  return t;
}

export function formatLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function defaultGuestBookingIsoDate(): string {
  return formatLocalIsoDate(minBookableGuestDay());
}

export function validateGuestBookableIsoDate(value: unknown): true | string {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return "Enter a booking date";
  if (!ISO_DATE_FORMAT.test(raw)) return "Use format YYYY-MM-DD";
  const [y, mo, d] = raw.split("-").map(Number);
  const date = new Date(y, mo - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d
  ) {
    return "Invalid date";
  }
  const min = minBookableGuestDay();
  const day = startOfLocalDay(date);
  if (day.getTime() < min.getTime()) {
    return "Book from tomorrow onward";
  }
  return true;
}

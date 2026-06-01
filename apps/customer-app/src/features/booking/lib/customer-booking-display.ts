import {
  minutesToSlot,
  type CustomerBooking,
  slotToMinutes,
  slotsToRangeFields,
} from "@repo/booking-reservation";

/** Minutes per slot when booking; aligns with unit minimum reservation when known. */
export function unitMinimumReservationMinutes(
  minimumReservationTimeHours: number | undefined | null,
): number {
  const raw = minimumReservationTimeHours ?? 1;
  const hrs = Number.isFinite(raw) && raw > 0 ? raw : 1;
  return Math.max(1, Math.round(hrs * 60));
}

/**
 * Half-open window [start, end) matching booking creation: one slot string per
 * `slotMinutes` step. Uses unit slot length when provided; otherwise infers from
 * consecutive slots (see `slotsToRangeFields`).
 */
export function resolveCustomerBookingTimeWindow(
  slots: string[],
  slotMinutes?: number | null,
): { startHm: string; endHm: string; durationMinutes: number } | null {
  const sorted = [...slots]
    .map((s) => s.trim())
    .filter(Boolean)
    .sort();
  if (sorted.length === 0) return null;

  const step =
    slotMinutes != null &&
    Number.isFinite(slotMinutes) &&
    slotMinutes > 0
      ? Math.round(slotMinutes)
      : null;

  if (step != null) {
    const mins = sorted
      .map((s) => slotToMinutes(s))
      .filter((m): m is number => m != null)
      .sort((a, b) => a - b);
    if (mins.length === 0) return null;
    const startMin = mins[0]!;
    const lastStart = mins[mins.length - 1]!;
    const endMin = lastStart + step;
    return {
      startHm: minutesToSlot(startMin),
      endHm: minutesToSlot(endMin),
      durationMinutes: endMin - startMin,
    };
  }

  const r = slotsToRangeFields(sorted);
  const startM = slotToMinutes(r.start);
  const endM = slotToMinutes(r.end);
  if (startM == null || endM == null) return null;
  return {
    startHm: r.start,
    endHm: r.end,
    durationMinutes: endM - startM,
  };
}

export function formatCustomerBookingDurationLabel(
  durationMinutes: number,
): string {
  if (durationMinutes <= 0) return "";
  const h = Math.floor(durationMinutes / 60);
  const m = durationMinutes % 60;
  const parts: string[] = [];
  if (h > 0) parts.push(`${h} hour${h === 1 ? "" : "s"}`);
  if (m > 0) parts.push(`${m} min`);
  return parts.length > 0 ? parts.join(" ") : "";
}

export function formatBookingDateLabel(isoDate: string): string {
  if (!isoDate) return "";
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatSlotsRange(slots: string[]): string {
  if (slots.length === 0) return "";
  const sorted = [...slots].sort();
  if (sorted.length === 1) return sorted[0]!;
  return `${sorted[0]} — ${sorted[sorted.length - 1]!}`;
}

function hmToAmPm(hm: string): string {
  const parts = hm.split(":");
  const h24 = Number(parts[0]);
  const minute = Number(parts[1]);
  if (!Number.isFinite(h24) || !Number.isFinite(minute)) return hm;
  const isPm = h24 >= 12;
  let h12 = h24 % 12;
  if (h12 === 0) h12 = 12;
  const mm = String(minute).padStart(2, "0");
  return `${h12}:${mm} ${isPm ? "PM" : "AM"}`;
}

/** 24h `HH:mm` → locale-style 12h for customer-facing labels. */
export function formatSlotHmAmPm(hm: string): string {
  return hmToAmPm(hm);
}

/** First slot start → exclusive end, as 12h range (uses inferred step from slots). */
export function formatSlotsRangeAmPm(slots: string[]): string {
  const w = resolveCustomerBookingTimeWindow(slots, null);
  if (!w) return "";
  if (w.durationMinutes <= 0) return hmToAmPm(w.startHm);
  return `${hmToAmPm(w.startHm)} – ${hmToAmPm(w.endHm)}`;
}

export function customerStatusLabel(status: CustomerBooking["status"]): string {
  switch (status) {
    case "PENDING_APPROVAL":
      return "Pending approval";
    case "APPROVED":
      return "Approved";
    case "CONFIRMED":
      return "Confirmed";
    case "CANCELLED":
      return "Cancelled";
    case "REJECTED":
      return "Rejected";
    default:
      return status;
  }
}

export function tabUpcomingFilter(b: CustomerBooking): boolean {
  return (
    b.status === "CONFIRMED" ||
    b.status === "APPROVED" ||
    b.status === "PENDING_APPROVAL"
  );
}

export function tabPastFilter(b: CustomerBooking, todayIso: string): boolean {
  if (!tabUpcomingFilter(b)) return false;
  return b.booking_date < todayIso;
}

export function tabCancelledFilter(b: CustomerBooking): boolean {
  return b.status === "CANCELLED" || b.status === "REJECTED";
}

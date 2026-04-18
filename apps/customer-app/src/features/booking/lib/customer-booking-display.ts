import type { CustomerBooking } from "@repo/booking-reservation";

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

/** First / last slot as a readable local-time range (12h). */
export function formatSlotsRangeAmPm(slots: string[]): string {
  if (slots.length === 0) return "";
  const sorted = [...slots].sort();
  if (sorted.length === 1) return hmToAmPm(sorted[0]!);
  return `${hmToAmPm(sorted[0]!)} – ${hmToAmPm(sorted[sorted.length - 1]!)}`;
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

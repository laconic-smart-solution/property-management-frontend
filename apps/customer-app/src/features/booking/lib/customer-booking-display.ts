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

export function customerStatusLabel(status: CustomerBooking["status"]): string {
  switch (status) {
    case "PENDING_APPROVAL":
      return "Pending approval";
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
  return b.status === "CONFIRMED" || b.status === "PENDING_APPROVAL";
}

export function tabPastFilter(b: CustomerBooking, todayIso: string): boolean {
  if (!tabUpcomingFilter(b)) return false;
  return b.booking_date < todayIso;
}

export function tabCancelledFilter(b: CustomerBooking): boolean {
  return b.status === "CANCELLED" || b.status === "REJECTED";
}

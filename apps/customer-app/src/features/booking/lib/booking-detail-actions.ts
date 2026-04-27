import type { CustomerBooking } from "@repo/booking-reservation";

/** Local calendar YYYY-MM-DD (user's timezone). */
export function localTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** True when `booking_date` is the same local calendar day as today. */
export function isBookingDateTodayLocal(bookingDate: string): boolean {
  const part = bookingDate.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(part)) return false;
  return part === localTodayIso();
}

/**
 * Modify / cancel are only allowed while the booking awaits approval.
 * After `APPROVED` (or later), the customer cannot change or cancel from the app.
 */
export function canCustomerModifyOrCancelBooking(params: {
  status: CustomerBooking["status"];
  bookingDate: string;
}): boolean {
  const { status, bookingDate } = params;
  if (status !== "PENDING_APPROVAL") return false;
  if (isBookingDateTodayLocal(bookingDate)) return false;
  return true;
}

export function customerModifyCancelBlockedReason(params: {
  status: CustomerBooking["status"];
  bookingDate: string;
}): string | null {
  const { status, bookingDate } = params;
  if (status !== "PENDING_APPROVAL") return null;
  if (isBookingDateTodayLocal(bookingDate)) {
    return "Modify and cancel are not available on the day of your booking.";
  }
  return null;
}

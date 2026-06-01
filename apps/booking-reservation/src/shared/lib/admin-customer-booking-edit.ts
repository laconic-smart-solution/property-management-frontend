import type { CustomerBookingStatus } from "../types/booking.types";

/** Matches backend: PENDING_APPROVAL, APPROVED, CONFIRMED bookings may be edited. */
export function canAdminEditCustomerBookingStatus(status: CustomerBookingStatus): boolean {
  return status === "PENDING_APPROVAL" || status === "APPROVED" || status === "CONFIRMED";
}

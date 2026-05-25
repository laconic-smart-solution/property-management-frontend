/**
 * Booking module shared layer: `api` → `services` (same flow as property-management).
 */

export { extractApiErrorMessage } from "./api/extract-api-error-message";
export { bookingsClient, setBookingsAuthToken } from "./api/bookings-client";
export { prtyClient as propertyManagementClient } from "@repo/property-management/src/shared/api/prty-client";
export { bookingService } from "./services/booking.service";
export {
  buildSlotsFromRange,
  minutesToSlot,
  slotToMinutes,
  slotsToRangeFields,
} from "./lib/customer-booking-slot-range";
export type * from "./types/booking-api.types";
export type * from "./types/booking.types";

/**
 * Booking module shared layer: `api` → `services` (same flow as property-management).
 */

export { extractApiErrorMessage } from "./api/extract-api-error-message";
export { bookingsClient, setBookingsAuthToken } from "./api/bookings-client";
export { bookingService } from "./services/booking.service";
export type * from "./types/booking-api.types";
export type * from "./types/booking.types";

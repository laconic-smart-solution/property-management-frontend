import {
  bookingService,
  type CustomerBooking,
  type CustomerBookingEditRequest,
  type CustomerBookingSubmitRequest,
} from "@repo/booking-reservation";

export const customerBookingService = {
  listMyBookings: async (): Promise<CustomerBooking[]> =>
    bookingService.listMyCustomerBookings(),

  getMyBookingById: async (id: string): Promise<CustomerBooking | undefined> =>
    bookingService.getMyCustomerBookingById(id),

  submitBooking: async (
    request: CustomerBookingSubmitRequest,
  ): Promise<CustomerBooking> => bookingService.submitCustomerBooking(request),

  updateMyBooking: async (
    id: string,
    body: CustomerBookingEditRequest,
  ): Promise<CustomerBooking | undefined> =>
    bookingService.updateMyCustomerBooking(id, body),

  /** PATCH `/customer-bookings/{id}/status` with `CANCELLED`. */
  cancelMyBooking: async (id: string): Promise<CustomerBooking | undefined> =>
    bookingService.updateCustomerBookingStatus(id, "CANCELLED"),
};

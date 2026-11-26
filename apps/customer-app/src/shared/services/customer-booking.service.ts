import {
  bookingService,
  type CustomerBooking,
  type CustomerBookingEditRequest,
  type CustomerBookingPageRequest,
  type CustomerBookingPageResult,
  type CustomerBookingSubmitRequest,
} from "@repo/booking-reservation";

export const customerBookingService = {
  listMyBookings: async (): Promise<CustomerBooking[]> =>
    bookingService.listMyCustomerBookings(),

  /**
   * `POST /api/v1/bookings/my/pageable` — JWT-scoped customer bookings only.
   * Do not call the admin `/customer-bookings/pageable` from the customer app.
   */
  pageMyBookings: async (
    body: CustomerBookingPageRequest,
  ): Promise<CustomerBookingPageResult> =>
    bookingService.pageMyCustomerBookings(body),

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
    bookingService.cancelMyCustomerBooking(id),
};

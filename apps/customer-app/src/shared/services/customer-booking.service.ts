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
   * `POST /api/v1/bookings/customer-bookings/pageable` (OpenAPI `CustomerBookingAdminPageRequest`).
   * Optional `authServerUserId` is merged into `filter` for server-side scoping.
   */
  pageMyBookings: async (
    body: CustomerBookingPageRequest,
    authServerUserId?: string,
  ): Promise<CustomerBookingPageResult> =>
    bookingService.pageCustomerBookings({
      ...body,
      filter: {
        ...body.filter,
        ...(authServerUserId ? { authServerUserId } : {}),
      },
    }),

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

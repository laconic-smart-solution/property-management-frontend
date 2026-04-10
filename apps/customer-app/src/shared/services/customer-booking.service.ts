import {
  bookingService,
  type CustomerBooking,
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
};

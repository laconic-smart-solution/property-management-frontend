import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customerBookingService } from "@customer-app/shared/services/customer-booking.service";
import { customerKeys } from "./customer.query-keys";

export function useMyCustomerBookings(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: customerKeys.bookings.list(),
    queryFn: () => customerBookingService.listMyBookings(),
    enabled,
  });
}

export function useMyCustomerBooking(
  bookingId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const id = String(bookingId ?? "");
  return useQuery({
    queryKey: customerKeys.bookings.detail(id),
    queryFn: () => customerBookingService.getMyBookingById(id),
    enabled: enabled && id.trim().length > 0,
  });
}

export function useSubmitCustomerBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: customerBookingService.submitBooking,
    onSuccess: (created) => {
      void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
      void qc.setQueryData(customerKeys.bookings.detail(created.id), created);
    },
  });
}

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import type { CustomerBookingEditRequest } from "@repo/booking-reservation";
import axios from "axios";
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
    onError: (error: unknown) => {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        showToast.error({
          title: "Booking conflict",
          description:
            "The selected time is already taken. Please choose another time range.",
        });
        return;
      }
      showToast.error({
        title: "Request failed",
        description: extractApiErrorMessage(error),
      });
    },
  });
}

export function useUpdateMyCustomerBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      bookingId,
      ...body
    }: { bookingId: string } & CustomerBookingEditRequest) =>
      customerBookingService.updateMyBooking(bookingId, body),
    onSuccess: (updated, variables) => {
      void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
      if (updated) {
        void qc.setQueryData(
          customerKeys.bookings.detail(variables.bookingId),
          updated,
        );
      }
    },
  });
}

export function useCancelMyCustomerBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ bookingId }: { bookingId: string }) =>
      customerBookingService.cancelMyBooking(bookingId),
    onSuccess: (updated, variables) => {
      void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
      if (updated) {
        void qc.setQueryData(
          customerKeys.bookings.detail(variables.bookingId),
          updated,
        );
      }
    },
  });
}


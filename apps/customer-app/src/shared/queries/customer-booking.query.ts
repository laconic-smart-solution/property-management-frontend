import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import type { CustomerBookingEditRequest } from "@repo/booking-reservation";
import axios from "axios";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveAuthServerUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerBookingService } from "@customer-app/shared/services/customer-booking.service";
import { customerKeys } from "./customer.query-keys";

const MY_BOOKINGS_PAGE_SIZE = 500;

/**
 * My bookings via `POST .../customer-bookings/pageable`.
 * Use `bookingReference` for server-side search (OpenAPI `CustomerBookingAdminFilter.bookingReference`).
 */
export function useMyCustomerBookings(
  options: { enabled?: boolean; bookingReference?: string } = {},
) {
  const { enabled = true, bookingReference } = options;
  const session = useAuthSession();
  const authServerUserId = resolveAuthServerUserId(session)?.trim() || undefined;
  const refKey = bookingReference?.trim() ?? "";
  return useQuery({
    queryKey: customerKeys.bookings.list({
      bookingReference: refKey,
      authKey: authServerUserId ?? "",
    }),
    queryFn: async () => {
      const res = await customerBookingService.pageMyBookings(
        {
          pageNumber: 1,
          pageSize: MY_BOOKINGS_PAGE_SIZE,
          sortBy: "bookingDate",
          sortOrder: "DESC",
          filter: {
            ...(refKey ? { bookingReference: refKey } : {}),
          },
        },
        authServerUserId,
      );
      return res.data;
    },
    enabled: enabled && Boolean(session?.accessToken),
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
      if (axios.isAxiosError(error) && error.response?.status === 400) {
        const msg = extractApiErrorMessage(error);
        if (
          msg.includes("Complete your billing profile") ||
          msg.includes("taxpayer ID") ||
          msg.includes("billing or mailing address") ||
          msg.includes("legal name or company name")
        ) {
          showToast.error({
            title: "Profile required for instant booking",
            description: `${msg} Open Account and choose Edit profile to add your billing details.`,
          });
          return;
        }
        if (
          msg.includes("organization") ||
          msg.includes("Ask an admin") ||
          msg.includes("admin to complete")
        ) {
          showToast.error({
            title: "This space cannot be booked instantly",
            description: msg,
          });
          return;
        }
      }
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


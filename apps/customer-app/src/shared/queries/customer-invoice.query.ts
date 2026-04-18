import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customerInvoiceService } from "@customer-app/shared/services/customer-invoice.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

export function useMyBookingInvoice(bookingId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.invoices.byBooking(bookingId ?? 0),
    queryFn: () => customerInvoiceService.getMineByBookingId(bookingId ?? 0),
    enabled: typeof bookingId === "number" && bookingId > 0,
  });
}

export function useMyBookingReceipt(bookingId: number | undefined) {
  return useQuery({
    queryKey: [...customerKeys.invoices.byBooking(bookingId ?? 0), "receipt"] as const,
    queryFn: () => customerInvoiceService.getMyReceiptByBookingId(bookingId ?? 0),
    enabled: typeof bookingId === "number" && bookingId > 0,
  });
}

export function useCheckoutMyInvoice() {
  return useMutation({
    mutationFn: ({ invoiceId }: { invoiceId: number }) =>
      customerInvoiceService.checkoutMine(invoiceId),
  });
}

export function useMarkInvoicePaid(bookingId: number | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId }: { invoiceId: number }) =>
      customerInvoiceService.updateInvoiceStatus(invoiceId, "PAID"),
    onSuccess: () => {
      if (typeof bookingId === "number" && bookingId > 0) {
        void qc.invalidateQueries({
          queryKey: customerKeys.invoices.byBooking(bookingId),
        });
      }
    },
  });
}

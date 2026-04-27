import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CustomerInvoice } from "@customer-app/shared/types/customer-invoice.types";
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
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId }: { invoiceId: number }) =>
      customerInvoiceService.checkoutMine(invoiceId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: customerKeys.invoices.all() });
    },
  });
}

/** Temporary: mark tax invoice paid via `PATCH .../status` while Payni is not wired. */
export function useConfirmMyInvoicePaid() {
  const qc = useQueryClient();
  return useMutation<CustomerInvoice, Error, { invoiceId: number }>({
    mutationFn: ({ invoiceId }) => customerInvoiceService.setMineToPaid(invoiceId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: customerKeys.invoices.all() });
      void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
    },
  });
}

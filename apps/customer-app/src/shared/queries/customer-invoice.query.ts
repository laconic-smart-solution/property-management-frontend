import { useMutation, useQuery } from "@tanstack/react-query";
import { customerInvoiceService } from "@customer-app/shared/services/customer-invoice.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

export function useMyBookingInvoice(bookingId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.invoices.byBooking(bookingId ?? 0),
    queryFn: () => customerInvoiceService.getMineByBookingId(bookingId ?? 0),
    enabled: typeof bookingId === "number" && bookingId > 0,
  });
}

export function useCheckoutMyInvoice() {
  return useMutation({
    mutationFn: ({ invoiceId }: { invoiceId: number }) =>
      customerInvoiceService.checkoutMine(invoiceId),
  });
}

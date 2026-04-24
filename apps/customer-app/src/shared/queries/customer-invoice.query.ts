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

export function useBookingInvoicePageData(bookingId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.invoices.pageDataByBooking(bookingId ?? 0),
    queryFn: () => customerInvoiceService.getPageDataByBookingId(bookingId ?? 0),
    enabled: typeof bookingId === "number" && bookingId > 0,
  });
}

export function useTaxInvoiceImageNotes(taxInvoiceId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.invoices.imageNotes(taxInvoiceId ?? 0),
    queryFn: () =>
      customerInvoiceService.listImageNotes(taxInvoiceId as number),
    enabled: typeof taxInvoiceId === "number" && taxInvoiceId > 0,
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

function invalidateBookingInvoice(
  qc: ReturnType<typeof useQueryClient>,
  bookingId: number,
  taxInvoiceId: number,
) {
  void qc.invalidateQueries({ queryKey: customerKeys.invoices.byBooking(bookingId) });
  void qc.invalidateQueries({ queryKey: customerKeys.invoices.pageDataByBooking(bookingId) });
  void qc.invalidateQueries({ queryKey: customerKeys.invoices.imageNotes(taxInvoiceId) });
}

export function useSubmitManualPaymentProofMutation(bookingId: number | undefined) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { taxInvoiceId: number; file: File | null; note: string }) =>
      customerInvoiceService.submitManualPaymentProof(args),
    onSuccess: async (_data, { taxInvoiceId }) => {
      if (typeof bookingId === "number" && bookingId > 0) {
        invalidateBookingInvoice(qc, bookingId, taxInvoiceId);
      } else {
        void qc.invalidateQueries({ queryKey: customerKeys.invoices.all() });
      }
    },
  });
}

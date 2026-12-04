import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CustomerInvoice } from "@customer-app/shared/types/customer-invoice.types";
import {
  customerInvoiceDocumentFromTaxDetail,
  customerInvoiceFromTaxDetail,
  customerInvoiceService,
} from "@customer-app/shared/services/customer-invoice.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

export function useMyBookingInvoice(bookingId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.invoices.byBooking(bookingId ?? 0),
    queryFn: async (): Promise<CustomerInvoice | null> => {
      const invoice = await customerInvoiceService.getMineByBookingId(bookingId ?? 0);
      return invoice ?? null;
    },
    enabled: typeof bookingId === "number" && bookingId > 0,
  });
}

export function useMyBookingReceipt(bookingId: number | undefined) {
  return useQuery({
    queryKey: [...customerKeys.invoices.byBooking(bookingId ?? 0), "receipt"] as const,
    queryFn: async () => {
      const receipt = await customerInvoiceService.getMyReceiptByBookingId(bookingId ?? 0);
      return receipt ?? null;
    },
    enabled: typeof bookingId === "number" && bookingId > 0,
  });
}

export function useMyMaintenanceTicketInvoice(ticketId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.invoices.byMaintenanceTicket(ticketId ?? 0),
    queryFn: async (): Promise<CustomerInvoice | null> => {
      const invoice = await customerInvoiceService.getMineByMaintenanceTicketId(ticketId ?? 0);
      return invoice ?? null;
    },
    enabled: typeof ticketId === "number" && ticketId > 0,
  });
}

export function useMyMaintenanceTicketReceipt(ticketId: number | undefined) {
  return useQuery({
    queryKey: [...customerKeys.invoices.byMaintenanceTicket(ticketId ?? 0), "receipt"] as const,
    queryFn: async () => {
      const receipt =
        await customerInvoiceService.getMyReceiptByMaintenanceTicketId(ticketId ?? 0);
      return receipt ?? null;
    },
    enabled: typeof ticketId === "number" && ticketId > 0,
  });
}

export function useCheckoutMyInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId }: { invoiceId: number }) =>
      customerInvoiceService.checkoutMine(invoiceId),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: customerKeys.invoices.all() });
      void qc.invalidateQueries({ queryKey: customerKeys.leases.all() });
    },
  });
}

export function useCustomerInvoicesPage(params: {
  pageNumber: number;
  pageSize: number;
  entityTypeFilter?: string;
}) {
  const bodyKey = JSON.stringify(params);
  return useQuery({
    queryKey: customerKeys.invoices.minePage(bodyKey),
    queryFn: () =>
      customerInvoiceService.pageMine({
        pageNumber: params.pageNumber,
        pageSize: params.pageSize,
        filter: params.entityTypeFilter
          ? { entityType: params.entityTypeFilter }
          : undefined,
      }),
    placeholderData: keepPreviousData,
  });
}

export function useCustomerInvoiceMineSummary(invoiceId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.invoices.mineDetail(invoiceId ?? 0),
    queryFn: async () => {
      const dto = await customerInvoiceService.getMineDetailDto(invoiceId!);
      return customerInvoiceFromTaxDetail(dto);
    },
    enabled: typeof invoiceId === "number" && invoiceId > 0,
  });
}

export function useSubmitMyInvoiceManualPayment() {
  const qc = useQueryClient();
  return useMutation<
    CustomerInvoice,
    Error,
    { invoiceId: number; imageUrl?: string; note?: string }
  >({
    mutationFn: ({ invoiceId, imageUrl, note }) =>
      customerInvoiceService.submitManualPaymentMine(invoiceId, {
        imageUrl,
        note,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: customerKeys.invoices.all() });
      void qc.invalidateQueries({ queryKey: customerKeys.bookings.all() });
      void qc.invalidateQueries({ queryKey: customerKeys.leases.all() });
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
      void qc.invalidateQueries({ queryKey: customerKeys.leases.all() });
    },
  });
}

/** Itemized invoice document (line items, VAT, bank/remarks) — works for unpaid and paid rows. */
export function useCustomerInvoiceDocument(invoiceId: number | undefined) {
  return useQuery({
    queryKey: [...customerKeys.invoices.mineDetail(invoiceId ?? 0), "document"] as const,
    queryFn: async () => {
      const dto = await customerInvoiceService.getMineDetailDto(invoiceId ?? 0);
      return customerInvoiceDocumentFromTaxDetail(dto);
    },
    enabled: typeof invoiceId === "number" && invoiceId > 0,
  });
}

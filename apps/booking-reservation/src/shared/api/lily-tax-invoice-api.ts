import { lilyBillingClient } from "./lily-billing-client";

type BillingApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T | null;
  meta?: {
    page?: number;
    size?: number;
    totalElements?: number;
    totalPages?: number;
  } | null;
};

export type TaxInvoiceListItem = {
  id: number;
  taxInvoiceNumber: string | null;
  documentDate: string | null;
  customerName: string | null;
  status: string | null;
  grandTotal: string | number | null;
  entityType?: string | null;
  entityId?: number | null;
};

export async function getBookingTaxInvoices(bookingId: number): Promise<TaxInvoiceListItem[]> {
  const res = await lilyBillingClient.post<BillingApiEnvelope<TaxInvoiceListItem[]>>(
    "/tax-invoices/pageable",
    {
      pageNumber: 1,
      pageSize: 50,
      sortBy: "documentDate",
      sortOrder: "DESC",
      filter: {
        entityType: "CUSTOMER_BOOKING",
        entityId: bookingId,
      },
    },
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load booking invoices");
  }
  return payload.data;
}


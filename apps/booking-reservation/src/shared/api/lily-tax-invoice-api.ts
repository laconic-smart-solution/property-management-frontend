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

export async function getBookingTaxInvoices(
  bookingId: number,
  options?: { entityType?: string; taxInvoiceNumber?: string },
): Promise<TaxInvoiceListItem[]> {
  try {
    const contractRes = await lilyBillingClient.post<BillingApiEnvelope<TaxInvoiceListItem[]>>(
      "/tax-invoices/pageable",
      {
        pageNumber: 1,
        pageSize: 50,
        sortBy: "documentDate",
        sortOrder: "DESC",
        filter: {
          entityType: options?.entityType || "BOOKING_CONTRACT",
          entityId: bookingId,
        },
      },
    );
    if (contractRes.data?.data && contractRes.data.data.length > 0) {
      return contractRes.data.data;
    }
  } catch {
    // ignore and try fallback
  }

  if (options?.taxInvoiceNumber) {
    try {
      const numRes = await lilyBillingClient.post<BillingApiEnvelope<TaxInvoiceListItem[]>>(
        "/tax-invoices/pageable",
        {
          pageNumber: 1,
          pageSize: 50,
          filter: {
            taxInvoiceNumber: options.taxInvoiceNumber,
          },
        },
      );
      if (numRes.data?.data && numRes.data.data.length > 0) {
        return numRes.data.data;
      }
    } catch {
      // ignore and try fallback
    }
  }

  try {
    const legacyRes = await lilyBillingClient.post<BillingApiEnvelope<TaxInvoiceListItem[]>>(
      "/tax-invoices/pageable",
      {
        pageNumber: 1,
        pageSize: 50,
        filter: {
          entityType: "CUSTOMER_BOOKING",
          entityId: bookingId,
        },
      },
    );
    return legacyRes.data?.data || [];
  } catch {
    return [];
  }
}


import axios from "axios";
import { customerInvoiceClient } from "@customer-app/shared/api/customer-invoice-client";
import {
  type CustomerInvoice,
  type CustomerInvoiceCheckoutResponse,
  type CustomerInvoiceStatus,
  type CustomerPaymentReceipt,
  type InvoiceApiEnvelope,
  isPostIssueTaxInvoiceStatus,
} from "@customer-app/shared/types/customer-invoice.types";

type TaxInvoiceListItemDto = {
  id?: number;
  status?: string;
  taxInvoiceNumber?: string;
  documentDate?: string;
  grandTotal?: number;
  linkedBookingReference?: string;
  linkedBookingId?: string;
  bookingId?: number;
};

type TaxInvoiceDetailDto = {
  id?: number;
  status?: string;
  organizationId?: number;
  bookingId?: number;
  document?: {
    documentDate?: string;
    taxInvoiceNumber?: string;
    linkedBookingReference?: string;
    linkedBookingId?: string;
  };
  subtotal?: number;
  beforeVat?: number;
  vatAmount?: number;
  grandTotal?: number;
  paymentProvider?: string;
  payniTransactionId?: string;
  payniRedirectUrl?: string;
  paidAt?: string;
};

/** `InvcInvoiceCheckoutResponse` in api-docs (Payni session). */
type InvoiceCheckoutResponseDto = {
  transactionId?: string;
  redirectUrl?: string;
};

/** Lily JSON may use camelCase or snake_case for Payni fields (see `TaxInvoiceDetailDto` in api-docs). */
function pickPayniString(
  d: TaxInvoiceDetailDto,
  camel: "payniTransactionId" | "payniRedirectUrl",
  snake: "payni_transaction_id" | "payni_redirect_url",
): string {
  const raw = d as Record<string, unknown>;
  const a = d[camel];
  const b = raw[snake];
  if (typeof a === "string" && a.trim()) return a.trim();
  if (typeof b === "string" && b.trim()) return b.trim();
  return "";
}

const DEFAULT_CURRENCY = "THB";
const nowIso = () => new Date().toISOString();

function mapDetailToCustomerInvoice(d: TaxInvoiceDetailDto): CustomerInvoice {
  const documentDate = d.document?.documentDate?.trim() ?? "";
  const id = d.id;
  if (id == null) {
    throw new Error("Tax invoice id missing");
  }
  return {
    id,
    createdAt: documentDate || nowIso(),
    updatedAt: documentDate || nowIso(),
    invoiceNumber: d.document?.taxInvoiceNumber?.trim() ?? "",
    bookingId: d.bookingId ?? 0,
    bookingReference: d.document?.linkedBookingReference?.trim() ?? "",
    authServerUserId: "",
    unitRef: "",
    bookingDate: documentDate,
    amount: d.grandTotal ?? d.subtotal ?? d.beforeVat ?? 0,
    currencyCode: DEFAULT_CURRENCY,
    status: (d.status as CustomerInvoiceStatus) ?? "ISSUED",
    paymentProvider: d.paymentProvider?.trim() ?? "",
    payniTransactionId: pickPayniString(d, "payniTransactionId", "payni_transaction_id"),
    payniRedirectUrl: pickPayniString(d, "payniRedirectUrl", "payni_redirect_url"),
    paidAt: d.paidAt?.trim() ? d.paidAt : null,
    invoicePdfUrl: "",
  };
}

function mapDetailToCustomerReceipt(
  d: TaxInvoiceDetailDto,
): CustomerPaymentReceipt {
  const inv = mapDetailToCustomerInvoice(d);
  return {
    ...inv,
    receiptPdfUrl: "",
  };
}

async function getTaxInvoiceDetail(id: number): Promise<TaxInvoiceDetailDto> {
  const res = await customerInvoiceClient.get<
    InvoiceApiEnvelope<TaxInvoiceDetailDto>
  >(`/billing/tax-invoices/${id}`);
  return res.data.data;
}

function mapCheckoutApiData(
  data: unknown,
): CustomerInvoiceCheckoutResponse {
  if (data == null || typeof data !== "object") {
    return { transactionId: "", redirectUrl: "" };
  }
  const o = data as Record<string, unknown>;
  if (
    o.transactionId != null ||
    o.redirectUrl != null ||
    o.transaction_id != null ||
    o.redirect_url != null
  ) {
    const d = data as InvoiceCheckoutResponseDto & Record<string, unknown>;
    const tx =
      (typeof d.transactionId === "string" && d.transactionId) ||
      (typeof o.transaction_id === "string" && o.transaction_id) ||
      "";
    const url =
      (typeof d.redirectUrl === "string" && d.redirectUrl) ||
      (typeof o.redirect_url === "string" && o.redirect_url) ||
      "";
    if (tx.trim() || url.trim()) {
      return { transactionId: tx.trim(), redirectUrl: url.trim() };
    }
  }
  if ("id" in data && typeof (data as TaxInvoiceDetailDto).id === "number") {
    const d = data as TaxInvoiceDetailDto;
    return {
      transactionId: pickPayniString(
        d,
        "payniTransactionId",
        "payni_transaction_id",
      ),
      redirectUrl: pickPayniString(
        d,
        "payniRedirectUrl",
        "payni_redirect_url",
      ),
    };
  }
  const raw = data as Record<string, unknown>;
  const tx = [
    raw.payniTransactionId,
    raw.payni_transaction_id,
    raw.transactionId,
  ].find((v) => typeof v === "string" && v.trim().length > 0);
  const url = [
    raw.payniRedirectUrl,
    raw.payni_redirect_url,
    raw.redirectUrl,
  ].find((v) => typeof v === "string" && v.trim().length > 0);
  return {
    transactionId: typeof tx === "string" ? tx.trim() : "",
    redirectUrl: typeof url === "string" ? url.trim() : "",
  };
}

async function listTaxInvoicesForBooking(
  bookingId: number,
): Promise<TaxInvoiceListItemDto[]> {
  const res = await customerInvoiceClient.post<
    InvoiceApiEnvelope<TaxInvoiceListItemDto[]>
  >(`/billing/tax-invoices/pageable`, {
    pageNumber: 1,
    pageSize: 50,
    sortOrder: "DESC",
    filter: { bookingId },
  });
  return res.data.data ?? [];
}

/**
 * Picks the latest post‑issue tax invoice for the booking (ISSUED, PAID, OVERDUE, REFUNDED).
 * Draft / pending rows are ignored so the customer only sees an issued document.
 */
async function findPostIssueListItemId(
  bookingId: number,
): Promise<number | undefined> {
  const items = await listTaxInvoicesForBooking(bookingId);
  for (const row of items) {
    if (row.id != null && isPostIssueTaxInvoiceStatus(row.status)) {
      return row.id;
    }
  }
  return undefined;
}

export const customerInvoiceService = {
  getMineByBookingId: async (
    bookingId: number,
  ): Promise<CustomerInvoice | undefined> => {
    try {
      const listId = await findPostIssueListItemId(bookingId);
      if (listId == null) return undefined;
      const detail = await getTaxInvoiceDetail(listId);
      if (!isPostIssueTaxInvoiceStatus(detail.status)) return undefined;
      return mapDetailToCustomerInvoice(detail);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return undefined;
      }
      throw error;
    }
  },

  getMyReceiptByBookingId: async (
    bookingId: number,
  ): Promise<CustomerPaymentReceipt | undefined> => {
    try {
      const listId = await findPostIssueListItemId(bookingId);
      if (listId == null) return undefined;
      const detail = await getTaxInvoiceDetail(listId);
      if (detail.status !== "PAID") return undefined;
      return mapDetailToCustomerReceipt(detail);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return undefined;
      }
      throw error;
    }
  },

  /**
   * Payni checkout: `PATCH /api/v1/billing/tax-invoices/{taxInvoiceId}/checkout`
   * (see `InvcInvoiceCheckoutResponse` in api-docs: `transactionId`, `redirectUrl`).
   */
  checkoutMine: async (
    invoiceId: number,
  ): Promise<CustomerInvoiceCheckoutResponse> => {
    const res = await customerInvoiceClient.patch<
      InvoiceApiEnvelope<InvoiceCheckoutResponseDto>
    >(`/billing/tax-invoices/${invoiceId}/checkout`, {});
    return mapCheckoutApiData(res.data.data);
  },

  /**
   * `PATCH /api/v1/billing/tax-invoices/{id}/status` with `UpdateTaxInvoiceStatusRequest`
   * (`status: "PAID"`). Temporary path until online payment (Payni) is integrated end-to-end.
   */
  setMineToPaid: async (invoiceId: number): Promise<CustomerInvoice> => {
    await customerInvoiceClient.patch<InvoiceApiEnvelope<unknown>>(
      `/billing/tax-invoices/${invoiceId}/status`,
      { status: "PAID" },
    );
    const detail = await getTaxInvoiceDetail(invoiceId);
    return mapDetailToCustomerInvoice(detail);
  },
};

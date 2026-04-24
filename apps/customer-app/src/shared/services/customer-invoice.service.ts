import axios from "axios";
import { customerInvoiceClient } from "@customer-app/shared/api/customer-invoice-client";
import {
  type CustomerInvoice,
  type CustomerInvoiceCheckoutResponse,
  type CustomerInvoicePageData,
  type CustomerInvoiceStatus,
  type CustomerPaymentReceipt,
  type InvoiceApiEnvelope,
  type TaxInvoiceImageNote,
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
  seller?: {
    companyName?: string;
  };
  document?: {
    documentDate?: string;
    taxInvoiceNumber?: string;
    linkedBookingReference?: string;
    linkedBookingId?: string;
  };
  remarks?: {
    paymentInstructionTh?: string;
    bankAccountDetails?: string;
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

type ImageFileUploadResponse = {
  originalFileName?: string;
  storedFileName?: string;
  relativePath?: string;
  fileUrl?: string;
};

const DEFAULT_CURRENCY = "THB";
const nowIso = () => new Date().toISOString();

function paymentBlurbFromDetail(d: TaxInvoiceDetailDto): string {
  const a = d.remarks?.paymentInstructionTh?.trim() ?? "";
  const b = d.remarks?.bankAccountDetails?.trim() ?? "";
  return [a, b].filter(Boolean).join("\n\n");
}

function mapDetailToPageData(d: TaxInvoiceDetailDto): CustomerInvoicePageData {
  const inv = mapDetailToCustomerInvoice(d);
  return {
    id: inv.id,
    status: inv.status,
    invoiceNumber: inv.invoiceNumber,
    documentDate: inv.bookingDate,
    bookingReference: inv.bookingReference,
    amount: inv.amount,
    currencyCode: inv.currencyCode,
    paidAt: inv.paidAt,
    paymentProvider: inv.paymentProvider,
    payniRedirectUrl: inv.payniRedirectUrl,
    invoicePdfUrl: inv.invoicePdfUrl,
    sellerDisplayName: d.seller?.companyName?.trim() || "—",
    paymentBlurb: paymentBlurbFromDetail(d),
  };
}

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
    payniTransactionId: d.payniTransactionId?.trim() ?? "",
    payniRedirectUrl: d.payniRedirectUrl?.trim() ?? "",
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

async function listTaxInvoiceImageNotes(
  taxInvoiceId: number,
): Promise<TaxInvoiceImageNote[]> {
  const res = await customerInvoiceClient.get<
    InvoiceApiEnvelope<TaxInvoiceImageNote[]>
  >(`/billing/tax-invoices/${taxInvoiceId}/image-notes`);
  const rows = res.data.data ?? [];
  return rows.map((r) => ({
    id: r.id,
    taxInvoiceId: r.taxInvoiceId,
    imageUrl: r.imageUrl?.trim() ?? "",
    note: r.note?.trim() ?? "",
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  }));
}

async function uploadImageFile(
  file: File,
  folderPath?: string,
): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await customerInvoiceClient.post<
    InvoiceApiEnvelope<ImageFileUploadResponse>
  >(`/image/file${folderPath?.trim() ? `?folderPath=${encodeURIComponent(folderPath)}` : ""}`, form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  const url = res.data.data?.fileUrl?.trim();
  if (!url) {
    throw new Error(res.data.message || "Image upload did not return a URL");
  }
  return url;
}

async function createTaxInvoiceImageNote(
  taxInvoiceId: number,
  body: { imageUrl: string; note: string },
): Promise<TaxInvoiceImageNote> {
  const res = await customerInvoiceClient.post<
    InvoiceApiEnvelope<TaxInvoiceImageNote>
  >(`/billing/tax-invoices/${taxInvoiceId}/image-notes`, {
    ...(body.imageUrl.trim() ? { imageUrl: body.imageUrl.trim() } : {}),
    ...(body.note.trim() ? { note: body.note.trim() } : {}),
  });
  const row = res.data.data;
  if (!row) {
    throw new Error(res.data.message || "Failed to save payment note");
  }
  return {
    id: row.id,
    taxInvoiceId: row.taxInvoiceId,
    imageUrl: row.imageUrl?.trim() ?? "",
    note: row.note?.trim() ?? "",
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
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

  getPageDataByBookingId: async (
    bookingId: number,
  ): Promise<CustomerInvoicePageData | undefined> => {
    try {
      const listId = await findPostIssueListItemId(bookingId);
      if (listId == null) return undefined;
      const detail = await getTaxInvoiceDetail(listId);
      if (!isPostIssueTaxInvoiceStatus(detail.status)) return undefined;
      return mapDetailToPageData(detail);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return undefined;
      }
      throw error;
    }
  },

  listImageNotes: listTaxInvoiceImageNotes,

  uploadImageFile,

  createTaxInvoiceImageNote,

  /**
   * Upload proof image (optional if note-only), create image-note row, set invoice to PENDING.
   */
  submitManualPaymentProof: async (params: {
    taxInvoiceId: number;
    file: File | null;
    note: string;
  }): Promise<{ invoice: CustomerInvoice; imageNote: TaxInvoiceImageNote }> => {
    const { taxInvoiceId, file, note } = params;
    const trimmed = note.trim();
    if (!file && !trimmed) {
      throw new Error("Add a transfer slip image or a note (or both).");
    }
    let imageUrl = "";
    if (file) {
      imageUrl = await uploadImageFile(file, "tax-invoice-payments");
    }
    const imageNote = await createTaxInvoiceImageNote(taxInvoiceId, {
      imageUrl,
      note: trimmed,
    });
    await customerInvoiceClient.patch<InvoiceApiEnvelope<unknown>>(
      `/billing/tax-invoices/${taxInvoiceId}/status`,
      { status: "PENDING" },
    );
    const detail = await getTaxInvoiceDetail(taxInvoiceId);
    return { invoice: mapDetailToCustomerInvoice(detail), imageNote };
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

  /** Returns Payni redirect from current tax-invoice detail (no separate checkout route in API). */
  checkoutMine: async (
    invoiceId: number,
  ): Promise<CustomerInvoiceCheckoutResponse> => {
    const detail = await getTaxInvoiceDetail(invoiceId);
    return {
      transactionId: detail.payniTransactionId?.trim() ?? "",
      redirectUrl: detail.payniRedirectUrl?.trim() ?? "",
    };
  },

  updateInvoiceStatus: async (
    invoiceId: number,
    status: CustomerInvoiceStatus,
  ): Promise<CustomerInvoice> => {
    await customerInvoiceClient.patch<InvoiceApiEnvelope<unknown>>(
      `/billing/tax-invoices/${invoiceId}/status`,
      { status },
    );
    const detail = await getTaxInvoiceDetail(invoiceId);
    return mapDetailToCustomerInvoice(detail);
  },
};

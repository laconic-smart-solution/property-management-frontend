import { isAxiosError } from "axios";
import { lilyBillingClient } from "@/shared/api/lily-billing-client";
import type { LilyBillingApiResponse } from "@/shared/api/lily-tax-invoice-api";
import type { TaxInvoiceDetail } from "@/shared/api/lily-tax-invoice-api";

/** Sub-object on {@link GenerateReceiptRequestBody} (OpenAPI `Detail`). */
export type ReceiptGenerateDetail = {
  documentTitle?: string;
  documentDate?: string;
  footerDocumentLabel?: string;
};

/**
 * Lily `ReceiptDetailDto`. API fields `approveBy*` are the “received by” person in product copy.
 */
export type ReceiptDetail = {
  id?: number;
  status?: string | null;
  organizationId?: number | null;
  entityType?: string | null;
  entityId?: number | null;
  bookingId?: number | null;
  seller?: TaxInvoiceDetail["seller"];
  customer?: TaxInvoiceDetail["customer"];
  document?: TaxInvoiceDetail["document"];
  items?: TaxInvoiceDetail["items"];
  discount?: number | string | null;
  vatPercent?: number | string | null;
  subtotal?: number | string | null;
  beforeVat?: number | string | null;
  vatAmount?: number | string | null;
  grandTotal?: number | string | null;
  remarks?: TaxInvoiceDetail["remarks"];
  templateRevision?: string | null;
  paymentProvider?: string | null;
  payniTransactionId?: string | null;
  payniRedirectUrl?: string | null;
  paidAt?: string | null;
  receiptId?: number | null;
  invoiceId?: number | null;
  approveByUserId?: number | null;
  approveByUserEmail?: string | null;
  approveByUserName?: string | null;
  approvedDate?: string | null;
  /** Lily `Detail` — document line overrides when generating / on receipt DTO. */
  detail?: ReceiptGenerateDetail | null;
};

/** Defaults for admin “Generate receipt”: initial field values & placeholders (user may edit before POST `detail`). */
export const RECEIPT_GENERATE_FIXED_DOCUMENT_TITLE =
  "ORIGINAL TAX INVOICE / RECEIPT (7% VAT)";

export const RECEIPT_GENERATE_FIXED_FOOTER_LABEL =
  "Original tax invoice / Receipt · 7% VAT";

/** Request body matches Lily; `approveByUserId` is the receiving user in UI terms. */
export type GenerateReceiptRequestBody = {
  invoiceId: number;
  approveByUserId: number;
  approvedDate: string;
  detail?: ReceiptGenerateDetail;
};

export function mapReceiptDetailToTaxInvoiceDetail(r: ReceiptDetail): TaxInvoiceDetail {
  const invoiceId = r.invoiceId ?? r.id ?? 0;
  return {
    id: invoiceId,
    status: r.status ?? null,
    organizationId: r.organizationId ?? null,
    entityType: r.entityType,
    entityId: r.entityId ?? null,
    bookingId: r.bookingId ?? null,
    seller: r.seller ?? {},
    customer: r.customer ?? {},
    document: r.document ?? {},
    items: r.items ?? [],
    discount: r.discount ?? null,
    vatPercent: r.vatPercent ?? null,
    subtotal: r.subtotal ?? null,
    beforeVat: r.beforeVat ?? null,
    vatAmount: r.vatAmount ?? null,
    grandTotal: r.grandTotal ?? null,
    remarks: r.remarks ?? {},
    templateRevision: r.templateRevision ?? null,
    paymentProvider: r.paymentProvider ?? null,
    payniTransactionId: r.payniTransactionId ?? null,
    payniRedirectUrl: r.payniRedirectUrl ?? null,
    paidAt: r.paidAt ?? null,
  };
}

/** Numeric id for linking (prefer `receiptId`, then top-level `id`). */
export function receiptDetailNumericId(r: ReceiptDetail): number | null {
  const rid = r.receiptId ?? r.id;
  if (rid != null && Number.isFinite(Number(rid)) && Number(rid) > 0) {
    return Number(rid);
  }
  return null;
}

/**
 * `POST /api/v1/billing/receipts` — generate receipt for a tax invoice (one per invoice).
 */
export async function postGenerateReceipt(
  body: GenerateReceiptRequestBody,
): Promise<ReceiptDetail> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<ReceiptDetail>>(
    "/receipts",
    body,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to generate receipt");
  }
  return payload.data;
}

/**
 * `GET /api/v1/billing/receipts/by-invoice/{invoiceId}` — returns null if none.
 */
export async function getReceiptByInvoiceId(
  invoiceId: number,
): Promise<ReceiptDetail | null> {
  try {
    const res = await lilyBillingClient.get<LilyBillingApiResponse<ReceiptDetail>>(
      `/receipts/by-invoice/${invoiceId}`,
    );
    const payload = res.data;
    if (!payload.success || !payload.data) {
      return null;
    }
    return payload.data;
  } catch (e: unknown) {
    if (isAxiosError(e) && e.response?.status === 404) {
      return null;
    }
    throw e;
  }
}

/** `GET /api/v1/billing/receipts/{id}` */
export async function getReceiptById(receiptId: number): Promise<ReceiptDetail> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<ReceiptDetail>>(
    `/receipts/${receiptId}`,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load receipt");
  }
  return payload.data;
}

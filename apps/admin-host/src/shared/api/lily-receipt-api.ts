import { isAxiosError } from "axios";
import { lilyBillingClient } from "@/shared/api/lily-billing-client";
import type { LilyBillingApiResponse } from "@/shared/api/lily-tax-invoice-api";
import type { TaxInvoiceDetail } from "@/shared/api/lily-tax-invoice-api";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import { buildTaxInvoiceDraftPayload } from "@/pages/billing/tax-invoice-draft-api";

/** Legacy nested detail (still returned by Lily for older clients). */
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
  taxInvoiceNumber?: string | null;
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
  discountEnabled?: boolean | null;
  vatEnabled?: boolean | null;
  vatPercent?: number | string | null;
  subtotal?: number | string | null;
  beforeVat?: number | string | null;
  vatAmount?: number | string | null;
  grandTotal?: number | string | null;
  remarks?: TaxInvoiceDetail["remarks"];
  signatures?: TaxInvoiceDetail["signatures"];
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
  detail?: ReceiptGenerateDetail | null;
};

/** @deprecated Prefer receipt form titles from tax-invoice-document-kind. */
export const RECEIPT_GENERATE_FIXED_DOCUMENT_TITLE =
  "ORIGINAL TAX INVOICE / RECEIPT";

/** @deprecated Prefer document.label from form. */
export const RECEIPT_GENERATE_FIXED_FOOTER_LABEL =
  "Original tax invoice / Receipt";

/**
 * Which receipt resource to call: tax invoice receipts, or customer receipts
 * (`/customer-receipts`, same request and response shape).
 */
const TAX_RECEIPTS_PATH = "/receipts";

export type GenerateReceiptRequestBody = Record<string, unknown> & {
  invoiceId: number;
  approveByUserId: number;
  approvedDate: string;
  trxId?: number;
};

export function buildGenerateReceiptPayload(args: {
  values: TaxInvoiceFormValues;
  invoiceId: number;
  approveByUserId: number;
  approvedDate?: string;
  trxId?: number;
  /** Issue without company stamp / e-sign; server verifies the force-issue permission. */
  forceIssue?: boolean;
}): GenerateReceiptRequestBody {
  const refInvoice =
    args.values.items
      .slice()
      .reverse()
      .find((it) => it.referenceInvoice?.trim())
      ?.referenceInvoice?.trim() || "";
  const normalizedValues: TaxInvoiceFormValues = {
    ...args.values,
    items: args.values.items.map((it, idx, arr) => ({
      ...it,
      referenceInvoice: idx === arr.length - 1 ? refInvoice : "",
    })),
  };
  const base = buildTaxInvoiceDraftPayload(normalizedValues, null, {
    forceIssue: args.forceIssue,
  });
  delete base.draftId;
  return {
    ...base,
    invoiceId: args.invoiceId,
    approveByUserId: args.approveByUserId,
    approvedDate: args.approvedDate ?? new Date().toISOString(),
    ...(args.trxId != null && args.trxId > 0 ? { trxId: args.trxId } : {}),
  };
}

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
    discountEnabled: r.discountEnabled ?? null,
    vatEnabled: r.vatEnabled ?? null,
    vatPercent: r.vatPercent ?? null,
    subtotal: r.subtotal ?? null,
    beforeVat: r.beforeVat ?? null,
    vatAmount: r.vatAmount ?? null,
    grandTotal: r.grandTotal ?? null,
    remarks: r.remarks ?? {},
    signatures: r.signatures ?? {},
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
 * `POST /api/v1/billing/receipts` — upsert full receipt snapshot for a tax invoice.
 */
export async function postGenerateReceipt(
  body: GenerateReceiptRequestBody,
  apiPath = TAX_RECEIPTS_PATH,
): Promise<ReceiptDetail> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<ReceiptDetail>>(
    apiPath,
    body,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to generate receipt");
  }
  return payload.data;
}

/**
 * `PUT /api/v1/billing/receipts/{id}` — update full receipt snapshot.
 */
export async function putUpdateReceipt(
  receiptId: number,
  body: GenerateReceiptRequestBody,
  apiPath = TAX_RECEIPTS_PATH,
): Promise<ReceiptDetail> {
  const res = await lilyBillingClient.put<LilyBillingApiResponse<ReceiptDetail>>(
    `${apiPath}/${receiptId}`,
    body,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to update receipt");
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

/**
 * `GET /api/v1/billing/receipts/list-by-invoice/{invoiceId}` — returns all receipts for invoice.
 */
export async function listReceiptsByInvoiceId(
  invoiceId: number,
): Promise<ReceiptDetail[]> {
  try {
    const res = await lilyBillingClient.get<LilyBillingApiResponse<ReceiptDetail[]>>(
      `/receipts/list-by-invoice/${invoiceId}`,
    );
    const payload = res.data;
    if (!payload.success || !payload.data) {
      return [];
    }
    return payload.data;
  } catch (e: unknown) {
    if (isAxiosError(e) && e.response?.status === 404) {
      return [];
    }
    return [];
  }
}

/** `GET /api/v1/billing/receipts/{id}` */
export async function getReceiptById(
  receiptId: number,
  apiPath = TAX_RECEIPTS_PATH,
): Promise<ReceiptDetail> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<ReceiptDetail>>(
    `${apiPath}/${receiptId}`,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load receipt");
  }
  return payload.data;
}

/**
 * `GET /api/v1/billing/receipts/{id}/pdf` — opens a browser download (raw PDF, not JSON envelope).
 */
export async function downloadReceiptPdf(receiptId: number): Promise<void> {
  const res = await lilyBillingClient.get<Blob>(`/receipts/${receiptId}/pdf`, {
    responseType: "blob",
    headers: {
      Accept: "application/pdf",
    },
  });
  const blob = res.data;
  const dispositionRaw =
    res.headers["content-disposition"] ?? res.headers["Content-Disposition"];
  const disposition = Array.isArray(dispositionRaw)
    ? dispositionRaw[0]
    : dispositionRaw;
  let filename = `tax-invoice-${receiptId}.pdf`;
  if (typeof disposition === "string") {
    const m =
      /filename\*=UTF-8''([^;]+)|filename="([^"]+)"|filename=([^;]+)/i.exec(
        disposition,
      );
    const raw = m?.[1]?.trim() ?? m?.[2]?.trim() ?? m?.[3]?.trim();
    if (raw) {
      try {
        filename = decodeURIComponent(raw.replace(/^"|"$/g, ""));
      } catch {
        filename = raw.replace(/^"|"$/g, "");
      }
    }
  }
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * `GET /api/v1/billing/receipts/next-number` — dynamic sequence number (e.g. 202610-023).
 */
export async function getNextReceiptNumber(
  apiPath = TAX_RECEIPTS_PATH,
): Promise<string> {
  const res = await lilyBillingClient.get<
    LilyBillingApiResponse<string | { taxInvoiceNumber?: string; receiptNumber?: string }>
  >(`${apiPath}/next-number`);
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to get next receipt number");
  }
  if (typeof payload.data === "object" && payload.data !== null) {
    return String(payload.data.taxInvoiceNumber ?? payload.data.receiptNumber ?? "");
  }
  return typeof payload.data === "string" ? payload.data : String(payload.data);
}


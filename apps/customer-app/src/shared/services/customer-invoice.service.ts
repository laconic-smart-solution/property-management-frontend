import axios from "axios";
import { customerInvoiceClient } from "@customer-app/shared/api/customer-invoice-client";
import { toTnntPageResult } from "@customer-app/shared/lib/cust-tnnt-page.utils";
import {
  type CustomerInvoice,
  type CustomerInvoiceCheckoutResponse,
  type CustomerInvoiceStatus,
  type CustomerPaymentReceipt,
  type CustomerReceiptLineItem,
  type CustomerReceiptParty,
  type InvoiceApiEnvelope,
  isPostIssueTaxInvoiceStatus,
} from "@customer-app/shared/types/customer-invoice.types";

type TaxInvoiceDetailDto = {
  id?: number;
  status?: string;
  organizationId?: number;
  entityType?: string;
  entityId?: number;
  bookingId?: number;
  maintenanceTicketId?: number;
  seller?: {
    companyName?: string;
    address?: string;
    phone?: string;
    email?: string;
    taxId?: string;
  };
  customer?: {
    name?: string;
    address?: string;
    phone?: string;
    taxId?: string;
  };
  document?: {
    documentTitleTh?: string;
    documentTitleEn?: string;
    documentDate?: string;
    taxInvoiceNumber?: string;
    linkedBookingReference?: string;
    linkedBookingId?: string;
  };
  items?: {
    no?: number;
    description?: string;
    descriptionDetails?: string;
    quantity?: number;
    unit?: string;
    unitPrice?: number;
    amount?: number;
  }[];
  discount?: number;
  vatPercent?: number;
  subtotal?: number;
  beforeVat?: number;
  vatAmount?: number;
  grandTotal?: number;
  maintenanceTotalThb?: number;
  adminPayThb?: number;
  remarks?: {
    withholdingTaxNoteTh?: string;
    withholdingTaxNoteEn?: string;
    paymentInstructionTh?: string;
    bankAccountDetails?: string;
  };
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
  const maintenanceTicketId =
    d.maintenanceTicketId ??
    (d.entityType?.toUpperCase() === "MAINTENANCE_TICKET" && d.entityId != null
      ? d.entityId
      : undefined);
  return {
    id,
    createdAt: documentDate || nowIso(),
    updatedAt: documentDate || nowIso(),
    invoiceNumber: d.document?.taxInvoiceNumber?.trim() ?? "",
    bookingId: d.bookingId ?? 0,
    bookingReference: d.document?.linkedBookingReference?.trim() ?? "",
    maintenanceTicketId,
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

function mapPartySeller(s?: TaxInvoiceDetailDto["seller"]): CustomerReceiptParty | undefined {
  if (!s) return undefined;
  const name = s.companyName?.trim();
  const address = s.address?.trim();
  const phone = s.phone?.trim();
  const email = s.email?.trim();
  const taxId = s.taxId?.trim();
  if (!name && !address && !phone && !email && !taxId) return undefined;
  return { name, address, phone, email, taxId };
}

function mapPartyCustomer(
  c?: TaxInvoiceDetailDto["customer"],
): CustomerReceiptParty | undefined {
  if (!c) return undefined;
  const name = c.name?.trim();
  const address = c.address?.trim();
  const phone = c.phone?.trim();
  const taxId = c.taxId?.trim();
  if (!name && !address && !phone && !taxId) return undefined;
  return { name, address, phone, taxId };
}

function mapLineItems(items: TaxInvoiceDetailDto["items"]): CustomerReceiptLineItem[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  return items.map((row) => ({
    lineNo: row.no,
    description: String(row.description ?? "").trim() || "—",
    descriptionDetail: row.descriptionDetails?.trim(),
    quantity: row.quantity,
    unit: row.unit?.trim(),
    unitPrice: row.unitPrice,
    amount: row.amount,
  }));
}

function collectRemarksLines(r: TaxInvoiceDetailDto["remarks"]): string[] {
  if (r == null || typeof r !== "object") return [];
  const o = r as Record<string, unknown>;
  const keys = [
    "paymentInstructionTh",
    "bankAccountDetails",
    "withholdingTaxNoteTh",
    "withholdingTaxNoteEn",
  ] as const;
  const out: string[] = [];
  for (const k of keys) {
    const v = o[k];
    if (typeof v === "string" && v.trim()) out.push(v.trim());
  }
  return out;
}

function mapDetailToCustomerReceipt(
  d: TaxInvoiceDetailDto,
): CustomerPaymentReceipt {
  const inv = mapDetailToCustomerInvoice(d);
  const doc = d.document;
  const title =
    doc?.documentTitleEn?.trim() ||
    doc?.documentTitleTh?.trim() ||
    undefined;
  const maintTotal = d.maintenanceTotalThb;
  const adminPay = d.adminPayThb;
  const hasMaintSplit =
    maintTotal != null &&
    adminPay != null &&
    Number.isFinite(maintTotal) &&
    Number.isFinite(adminPay);
  return {
    ...inv,
    receiptPdfUrl: "",
    documentTitle: title,
    seller: mapPartySeller(d.seller),
    billTo: mapPartyCustomer(d.customer),
    lineItems: mapLineItems(d.items),
    subtotal: d.subtotal,
    discount: d.discount,
    beforeVat: d.beforeVat,
    vatPercent: d.vatPercent,
    vatAmount: d.vatAmount,
    remarksLines: collectRemarksLines(d.remarks),
    entityType: d.entityType?.trim(),
    entityId: d.entityId,
    ...(hasMaintSplit
      ? {
          maintenanceTotalThb: maintTotal as number,
          adminPayThb: adminPay as number,
        }
      : {}),
  };
}

async function getTaxInvoiceDetailMine(id: number): Promise<TaxInvoiceDetailDto> {
  const res = await customerInvoiceClient.get<
    InvoiceApiEnvelope<TaxInvoiceDetailDto>
  >(`/billing/tax-invoices/mine/${id}`);
  return res.data.data;
}

export type CustomerTaxInvoiceListItem = {
  id: number;
  invoiceNumber: string;
  documentDate: string;
  status: CustomerInvoiceStatus;
  amount: number;
  currencyCode: string;
  bookingReference: string;
  /** Polymorphic link: MAINTENANCE_TICKET, CUSTOMER_BOOKING, etc. */
  sourceEntityType?: string;
  entityId?: number;
};

function mapListRowToCustomerItem(row: TaxInvoiceDetailDtoLikeList): CustomerTaxInvoiceListItem {
  const id = row.id;
  if (id == null) {
    throw new Error("Invoice id missing");
  }
  const documentRaw = row.documentDate ?? row.document_date;
  const documentDate =
    typeof documentRaw === "string" && documentRaw.trim()
      ? documentRaw
      : "";
  const entityTypeStr =
    typeof row.entityType === "string"
      ? row.entityType
      : typeof row.entity_type === "string"
        ? row.entity_type
        : undefined;
  return {
    id,
    invoiceNumber: row.taxInvoiceNumber?.trim() ?? "",
    status: (row.status as CustomerInvoiceStatus) ?? "ISSUED",
    amount:
      typeof row.grandTotal === "number"
        ? row.grandTotal
        : typeof row.grand_total === "number"
          ? row.grand_total
          : 0,
    currencyCode: DEFAULT_CURRENCY,
    bookingReference:
      row.linkedBookingReference?.trim() ?? row.linked_booking_reference?.trim() ?? "",
    entityId: row.entityId ?? (typeof row.entity_id === "number" ? row.entity_id : undefined),
    documentDate: documentDate || "",
    sourceEntityType: entityTypeStr,
  };
}

/** List row shape (camelCase/snake tolerant). */
type TaxInvoiceDetailDtoLikeList = {
  id?: number;
  taxInvoiceNumber?: string;
  documentDate?: string;
  document_date?: string;
  linkedBookingReference?: string;
  linked_booking_reference?: string;
  status?: string;
  grandTotal?: number;
  grand_total?: number;
  entityType?: string;
  entity_type?: string;
  entityId?: number;
  entity_id?: number;
};

/** `GET /api/v1/billing/tax-invoices/latest/by-booking/{bookingId}` */
async function getLatestTaxInvoiceDetailByBooking(
  bookingId: number,
): Promise<TaxInvoiceDetailDto> {
  const res = await customerInvoiceClient.get<
    InvoiceApiEnvelope<TaxInvoiceDetailDto>
  >(`/billing/tax-invoices/latest/by-booking/${bookingId}`);
  return res.data.data;
}

/** `GET /api/v1/billing/tax-invoices/latest/by-maintenance-ticket/{ticketId}` */
async function getLatestTaxInvoiceDetailByMaintenanceTicket(
  ticketId: number,
): Promise<TaxInvoiceDetailDto> {
  const res = await customerInvoiceClient.get<
    InvoiceApiEnvelope<TaxInvoiceDetailDto>
  >(`/billing/tax-invoices/latest/by-maintenance-ticket/${ticketId}`);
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

/** Map full tax-invoice detail DTO to the compact customer invoice shape (incl. PayNi fields). */
export function customerInvoiceFromTaxDetail(d: TaxInvoiceDetailDto): CustomerInvoice {
  return mapDetailToCustomerInvoice(d);
}

/** Itemized document (line items, VAT, remarks) for any issued status. */
export function customerInvoiceDocumentFromTaxDetail(
  d: TaxInvoiceDetailDto,
): CustomerPaymentReceipt {
  return mapDetailToCustomerReceipt(d);
}

export const customerInvoiceService = {
  /**
   * Latest tax invoice for the booking (`GET .../tax-invoices/latest/by-booking/{bookingId}`).
   * Draft rows are hidden: only post‑issue statuses surface in the customer UI.
   */
  getMineByBookingId: async (
    bookingId: number,
  ): Promise<CustomerInvoice | undefined> => {
    try {
      const detail = await getLatestTaxInvoiceDetailByBooking(bookingId);
      if (detail?.id == null) return undefined;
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
      const detail = await getLatestTaxInvoiceDetailByBooking(bookingId);
      if (detail?.id == null) return undefined;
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
   * Latest tax invoice for a maintenance request (`GET .../tax-invoices/latest/by-maintenance-ticket/{ticketId}`).
   */
  getMineByMaintenanceTicketId: async (
    ticketId: number,
  ): Promise<CustomerInvoice | undefined> => {
    try {
      const detail = await getLatestTaxInvoiceDetailByMaintenanceTicket(ticketId);
      if (detail?.id == null) return undefined;
      if (!isPostIssueTaxInvoiceStatus(detail.status)) return undefined;
      return mapDetailToCustomerInvoice(detail);
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return undefined;
      }
      throw error;
    }
  },

  /** Paged invoices for the signed-in customer (`POST .../mine/pageable`). */
  pageMine: async (body: {
    pageNumber: number;
    pageSize: number;
    sortBy?: string;
    sortOrder?: "ASC" | "DESC";
    filter?: { entityType?: string };
  }) => {
    const res = await customerInvoiceClient.post<InvoiceApiEnvelope<unknown[]>>(
      `/billing/tax-invoices/mine/pageable`,
      {
        pageNumber: body.pageNumber,
        pageSize: body.pageSize,
        sortBy: body.sortBy ?? "documentDate",
        sortOrder: body.sortOrder ?? "DESC",
        filter: body.filter,
      },
    );
    const rawRows = Array.isArray(res.data.data) ? res.data.data : [];
    const items = rawRows.map((r) =>
      mapListRowToCustomerItem(r as TaxInvoiceDetailDtoLikeList),
    );
    return toTnntPageResult(items, res.data.meta, {
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
    });
  },

  getMineDetailDto: async (invoiceId: number): Promise<TaxInvoiceDetailDto> => {
    return getTaxInvoiceDetailMine(invoiceId);
  },

  getMyReceiptByMaintenanceTicketId: async (
    ticketId: number,
  ): Promise<CustomerPaymentReceipt | undefined> => {
    try {
      const detail = await getLatestTaxInvoiceDetailByMaintenanceTicket(ticketId);
      if (detail?.id == null) return undefined;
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
   * New Payni hosted checkout via Lily:
   * `PATCH /api/v1/billing/tax-invoices/{taxInvoiceId}/checkout`
   * → `{ transactionId, redirectUrl }` (open redirectUrl in Payni `/pay` popup).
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
   * Ask lily-backend to poll the Payni gateway status for this tax invoice.
   * If Payni reports SUCCESS/COMPLETED, the backend marks the invoice PAID.
   */
  confirmPaymentMine: async (invoiceId: number): Promise<boolean> => {
    try {
      const res = await customerInvoiceClient.post<InvoiceApiEnvelope<boolean>>(
        `/billing/tax-invoices/${invoiceId}/confirm`,
        {},
      );
      return Boolean(res.data.data);
    } catch {
      return false;
    }
  },

  /**
   * Bank-transfer proof: `POST .../tax-invoices/mine/{id}/manual-payment`.
   * Sets invoice status to PAYMENT_PENDING (transfer slip awaiting review).
   */
  submitManualPaymentMine: async (
    invoiceId: number,
    body: { imageUrl?: string; note?: string },
  ): Promise<CustomerInvoice> => {
    await customerInvoiceClient.post<InvoiceApiEnvelope<unknown>>(
      `/billing/tax-invoices/mine/${invoiceId}/manual-payment`,
      {
        imageUrl: body.imageUrl?.trim() || undefined,
        note: body.note?.trim() || undefined,
      },
    );
    const detail = await getTaxInvoiceDetailMine(invoiceId);
    return mapDetailToCustomerInvoice(detail);
  },

  /**
   * `PATCH /api/v1/billing/tax-invoices/{id}/status` with `UpdateTaxInvoiceStatusRequest`
   * (`status: "PAID"`). Prefer Pay Now (hosted Payni); keep as admin/manual fallback only.
   */
  setMineToPaid: async (invoiceId: number): Promise<CustomerInvoice> => {
    await customerInvoiceClient.patch<InvoiceApiEnvelope<unknown>>(
      `/billing/tax-invoices/${invoiceId}/status`,
      { status: "PAID" },
    );
    const detail = await getTaxInvoiceDetailMine(invoiceId);
    return mapDetailToCustomerInvoice(detail);
  },
};

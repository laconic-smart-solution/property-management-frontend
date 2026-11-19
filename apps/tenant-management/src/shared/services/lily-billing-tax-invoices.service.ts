import { lilyClient } from "@tenant-management/shared/api/lily-client";
import type { TnntPageMeta } from "@tenant-management/shared/types/tnnt-api.types";

export type TaxInvoiceStatusValue =
  | "DRAFT"
  | "PENDING"
  | "RECORDED"
  | "REQUIRED_APPROVAL"
  | "FINISHED_APPROVAL"
  | "PAYMENT_PENDING"
  | "PAID"
  | "ISSUED"
  | "OVERDUE"
  | "CANCELLED"
  | "FAILED"
  | "REFUNDED";

export const TAX_INVOICE_STATUS_OPTIONS: TaxInvoiceStatusValue[] = [
  "DRAFT",
  "PENDING",
  "RECORDED",
  "REQUIRED_APPROVAL",
  "FINISHED_APPROVAL",
  "ISSUED",
  "PAYMENT_PENDING",
  "PAID",
  "CANCELLED",
  "FAILED",
  "REFUNDED",
];

export const TAX_INVOICE_STATUS_DESCRIPTIONS: Record<
  TaxInvoiceStatusValue,
  string
> = {
  DRAFT: "Draft invoice — internal only, not yet finalized.",
  PENDING: "Pending payment / review.",
  RECORDED: "Recorded for accounting & revenue; not yet issued to customer.",
  REQUIRED_APPROVAL: "Waiting for internal approval before it can be issued.",
  FINISHED_APPROVAL: "Internal approval completed; ready to issue.",
  PAYMENT_PENDING: "Customer checkout or transfer proof submitted, awaiting verification.",
  PAID: "Payment received and settled.",
  ISSUED: "Officially issued to the customer.",
  OVERDUE: "Due date has passed without full payment.",
  CANCELLED: "Invoice cancelled and voided.",
  FAILED: "Payment attempt failed.",
  REFUNDED: "Payment refunded to customer.",
};

export const TAX_INVOICE_ENTITY_TYPES = [
  "CUSTOMER_BOOKING",
  "BOOKING_CONTRACT",
  "SERVICE_OFFER",
  "SERVICE_CONTRACT",
  "RENTAL_CONTRACT",
  "MAINTENANCE_TICKET",
] as const;

export type TaxInvoiceEntityType = (typeof TAX_INVOICE_ENTITY_TYPES)[number];

export function isTaxInvoiceEntityType(
  s: string | null | undefined,
): s is TaxInvoiceEntityType {
  return (
    s === "CUSTOMER_BOOKING" ||
    s === "BOOKING_CONTRACT" ||
    s === "SERVICE_OFFER" ||
    s === "SERVICE_CONTRACT" ||
    s === "RENTAL_CONTRACT" ||
    s === "MAINTENANCE_TICKET"
  );
}

export const TAX_INVOICE_ENTITY_TYPE_LABEL: Record<TaxInvoiceEntityType, string> = {
  CUSTOMER_BOOKING: "Customer booking",
  BOOKING_CONTRACT: "Booking",
  SERVICE_OFFER: "Service",
  SERVICE_CONTRACT: "Service contract",
  RENTAL_CONTRACT: "Rental contract",
  MAINTENANCE_TICKET: "Maintenance request",
};

export const TAX_INVOICE_ENTITY_FORM_OPTIONS: {
  value: TaxInvoiceEntityType;
  label: string;
}[] = TAX_INVOICE_ENTITY_TYPES.map((value) => ({
  value,
  label: TAX_INVOICE_ENTITY_TYPE_LABEL[value],
}));

export function formatTaxInvoiceEntitySummary(
  entityType: string | null | undefined,
  entityId: number | null | undefined,
  opts?: {
    linkedBookingReference?: string | null;
    bookingId?: number | null;
  },
): string {
  if (!entityType || !isTaxInvoiceEntityType(entityType)) {
    if (opts?.bookingId != null && opts.bookingId > 0) {
      return opts.linkedBookingReference?.trim() || `Booking #${opts.bookingId}`;
    }
    if (opts?.linkedBookingReference?.trim()) {
      return opts.linkedBookingReference.trim();
    }
    return "—";
  }
  if (entityId == null || !Number.isFinite(entityId) || entityId <= 0) {
    if (opts?.linkedBookingReference?.trim()) {
      return opts.linkedBookingReference.trim();
    }
    return "—";
  }
  if (entityType === "CUSTOMER_BOOKING" || entityType === "BOOKING_CONTRACT") {
    return opts?.linkedBookingReference?.trim() || `Booking #${entityId}`;
  }
  if (entityType === "MAINTENANCE_TICKET") {
    return opts?.linkedBookingReference?.trim() || `Maintenance request #${entityId}`;
  }
  if (entityType === "SERVICE_CONTRACT") {
    return `Service contract #${entityId}`;
  }
  if (entityType === "RENTAL_CONTRACT") {
    return `Rental contract #${entityId}`;
  }
  return `Service #${entityId}`;
}

export function taxInvoiceEntityBadgeClass(
  entityType: string | null | undefined,
): string {
  if (entityType === "SERVICE_OFFER") {
    return "bg-violet-50 text-violet-800 ring-1 ring-violet-200";
  }
  if (entityType === "SERVICE_CONTRACT") {
    return "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200";
  }
  if (entityType === "RENTAL_CONTRACT") {
    return "bg-blue-50 text-blue-900 ring-1 ring-blue-200";
  }
  if (entityType === "CUSTOMER_BOOKING" || entityType === "BOOKING_CONTRACT") {
    return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
  }
  if (entityType === "MAINTENANCE_TICKET") {
    return "bg-amber-50 text-amber-900 ring-1 ring-amber-200";
  }
  return "bg-teal-50 text-teal-800 ring-1 ring-teal-200";
}

export function statusBadgeClass(status: string | null | undefined): string {
  const s = status ?? "";
  if (s === "PAID" || s === "ISSUED") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  if (s === "RECORDED") {
    return "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200";
  }
  if (s === "CANCELLED" || s === "FAILED" || s === "REFUNDED") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  if (s === "DRAFT" || s === "PENDING") {
    return "bg-slate-50 text-slate-700 ring-1 ring-slate-200";
  }
  if (s === "PAYMENT_PENDING") {
    return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
  }
  if (s === "OVERDUE") {
    return "bg-orange-50 text-orange-800 ring-1 ring-orange-200";
  }
  return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
}

export function dueStateBadgeClass(dueState: string | null | undefined): string {
  if (dueState === "OVERDUE") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  if (dueState === "DUE_SOON") {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
  }
  return "bg-slate-50 text-slate-500 ring-1 ring-slate-200";
}

export function formatMoneyThb(
  value: string | number | null | undefined,
): string {
  if (value == null) return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return String(value);
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatDocumentDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export type TaxInvoiceListItem = {
  id: number;
  taxInvoiceNumber: string | null;
  documentDate: string | null;
  dueDate?: string | null;
  customerName: string | null;
  status: string | null;
  dueState?: "DUE_SOON" | "OVERDUE" | null;
  grandTotal: string | number | null;
  linkedBookingReference?: string | null;
  linkedBookingId?: string | null;
  bookingId?: number | null;
  organizationId?: number | null;
  entityType?: string | null;
  entityId?: number | null;
  documentTitleEn?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type TaxInvoiceSummary = {
  totalInvoices: number;
  totalAmount?: number | string | null;
  pending: number;
  issued?: number;
  issuedAmount?: number | string | null;
  paid: number;
  paidAmount?: number | string | null;
  dueSoon: number;
  dueSoonAmount?: number | string | null;
  overdue: number;
  overdueAmount?: number | string | null;
  recurringCount: number;
  revenue: number | string | null;
};

type LilyBillingApiResponse<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: TnntPageMeta | null;
};

export type TaxInvoiceListPageFilter = {
  organizationId?: number;
  customerUserId?: number;
  entityType?: TaxInvoiceEntityType;
  entityId?: number;
  status?: string;
  taxInvoiceNumber?: string;
  customerName?: string;
  search?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
  dueState?: "DUE_SOON" | "OVERDUE";
};

export type TaxInvoiceListPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: TaxInvoiceListPageFilter;
};

export const lilyBillingTaxInvoicesService = {
  page: async (
    body: TaxInvoiceListPageRequest,
  ): Promise<{ data: TaxInvoiceListItem[]; meta: TnntPageMeta | null }> => {
    const res = await lilyClient.post<LilyBillingApiResponse<TaxInvoiceListItem[]>>(
      "/billing/tax-invoices/pageable",
      {
        pageNumber: body.pageNumber ?? 1,
        pageSize: body.pageSize ?? 10,
        sortBy: body.sortBy ?? "documentDate",
        sortOrder: body.sortOrder ?? "DESC",
        filter: body.filter ?? {},
      },
    );
    const payload = res.data;
    const rows = Array.isArray(payload.data) ? payload.data : [];
    return { data: rows, meta: payload.meta ?? null };
  },

  summary: async (body: {
    filter?: TaxInvoiceListPageFilter;
  }): Promise<TaxInvoiceSummary> => {
    const res = await lilyClient.post<LilyBillingApiResponse<TaxInvoiceSummary>>(
      "/billing/tax-invoices/summary",
      body ?? {},
    );
    const payload = res.data;
    if (!payload.data) {
      return {
        totalInvoices: 0,
        pending: 0,
        paid: 0,
        dueSoon: 0,
        overdue: 0,
        recurringCount: 0,
        revenue: 0,
      };
    }
    return payload.data;
  },

  patchStatus: async (
    id: number,
    status: TaxInvoiceStatusValue,
  ): Promise<{ id: number; status: string }> => {
    const res = await lilyClient.patch<
      LilyBillingApiResponse<{ id: number; status: string }>
    >(`/billing/tax-invoices/${id}/status`, { status });
    return res.data.data!;
  },

  deleteAutoPrefixed: async (): Promise<{ deletedCount: number }> => {
    const res = await lilyClient.delete<
      LilyBillingApiResponse<{ deletedCount: number }>
    >("/billing/tax-invoices/auto-prefixed");
    return res.data.data ?? { deletedCount: 0 };
  },

  getReceiptByInvoiceId: async (
    invoiceId: number,
  ): Promise<{
    id?: number;
    receiptId?: number;
    taxInvoiceNumber?: string | null;
    document?: { taxInvoiceNumber?: string | null } | null;
  } | null> => {
    try {
      const res = await lilyClient.get<
        LilyBillingApiResponse<{
          id?: number;
          receiptId?: number;
          taxInvoiceNumber?: string | null;
          document?: { taxInvoiceNumber?: string | null } | null;
        }>
      >(`/billing/receipts/by-invoice/${invoiceId}`);
      return res.data?.data ?? null;
    } catch {
      return null;
    }
  },
};


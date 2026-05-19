/**
 * Tax invoice (billing) status from the API. Customer views only use rows that are
 * already issued (see {@link isPostIssueTaxInvoiceStatus}).
 */
export type CustomerTaxInvoiceStatus =
  | "DRAFT"
  | "PENDING"
  | "PAYMENT_PENDING"
  | "ISSUED"
  | "PAID"
  | "OVERDUE"
  | "CANCELLED"
  | "REFUNDED"
  | "FAILED";

export type CustomerInvoiceStatus = CustomerTaxInvoiceStatus;

/**
 * Shown in customer UI after the document is out of draft (includes proof pending review).
 */
export const POST_ISSUE_TAX_INVOICE_STATUSES: ReadonlySet<string> = new Set([
  "PENDING",
  "PAYMENT_PENDING",
  "ISSUED",
  "PAID",
  "OVERDUE",
  "REFUNDED",
]);

export function isPostIssueTaxInvoiceStatus(
  status: string | undefined,
): boolean {
  return Boolean(status && POST_ISSUE_TAX_INVOICE_STATUSES.has(status));
}

/** Unpaid but issued: modify/cancel rules for confirmed bookings. */
export function isCustomerTaxInvoiceUnpaidForModifyCancel(
  status: string | undefined,
): boolean {
  return status === "ISSUED" || status === "OVERDUE";
}

export function isCustomerTaxInvoicePaid(
  status: string | undefined,
): boolean {
  return status === "PAID";
}

export type CustomerInvoice = {
  id: number;
  createdAt: string;
  updatedAt: string;
  invoiceNumber: string;
  bookingId: number;
  bookingReference: string;
  /** Set when the tax invoice is linked to a maintenance ticket. */
  maintenanceTicketId?: number;
  authServerUserId: string;
  unitRef: string;
  bookingDate: string;
  amount: number;
  currencyCode: string;
  status: CustomerInvoiceStatus;
  paymentProvider: string;
  payniTransactionId: string;
  payniRedirectUrl: string;
  paidAt: string | null;
  /** Not present on tax-invoice DTO; reserved for a future document link. */
  invoicePdfUrl: string;
};

export type CustomerReceiptLineItem = {
  lineNo?: number;
  description: string;
  descriptionDetail?: string;
  quantity?: number;
  unit?: string;
  unitPrice?: number;
  amount?: number;
};

export type CustomerReceiptParty = {
  name?: string;
  address?: string;
  phone?: string;
  email?: string;
  taxId?: string;
};

/** Paid booking receipt: base invoice row plus tax-invoice detail from billing API. */
export type CustomerPaymentReceipt = CustomerInvoice & {
  receiptPdfUrl: string;
  documentTitle?: string;
  seller?: CustomerReceiptParty;
  billTo?: CustomerReceiptParty;
  lineItems?: CustomerReceiptLineItem[];
  subtotal?: number;
  discount?: number;
  beforeVat?: number;
  vatPercent?: number;
  vatAmount?: number;
  remarksLines?: string[];
  entityType?: string;
  entityId?: number;
  /** Maintenance invoice: full job cost (THB) when split billing is recorded. */
  maintenanceTotalThb?: number;
  /** Management / internal share of the job (THB). */
  adminPayThb?: number;
};

export type CustomerInvoiceCheckoutResponse = {
  transactionId: string;
  redirectUrl: string;
};

export type InvoiceApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
  code?: number;
  meta?: unknown;
};

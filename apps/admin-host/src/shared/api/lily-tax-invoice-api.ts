import { lilyBillingClient } from "@/shared/api/lily-billing-client";

/** Lily `ApiResponse<T>` envelope. */
export type LilyBillingApiResponse<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: LilyBillingPageMeta | null;
};

export type LilyBillingPageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

/** Matches `TaxInvoiceListItemDto` + `PATCH /{id}/status` body/response. */
export type TaxInvoicePaymentStatus = "UNPAID" | "PARTIAL_PAID" | "FULLY_PAID";

export type TaxInvoiceListItem = {
  id: number;
  taxInvoiceNumber: string | null;
  documentDate: string | null;
  dueDate?: string | null;
  billingDate?: string | null;
  customerName: string | null;
  status: string | null;
  paymentStatus?: TaxInvoicePaymentStatus | string | null;
  grandTotal: string | number | null;
  totalPaid?: number | string | null;
  remainingAmount?: number | string | null;
  linkedBookingReference: string | null;
  linkedBookingId: string | null;
  /** When `entityType` is `CUSTOMER_BOOKING`, same as `entityId`; otherwise often null. */
  bookingId: number | null;
  organizationId: number | null;
  entityType?: string | null;
  entityId?: number | null;
  /** English document title when returned by Lily (e.g. for receipt vs invoice in the list). */
  documentTitleEn?: string | null;
  dueState?: "DUE_SOON" | "OVERDUE" | null;
  /** Local ERP GL voucher linked to this invoice (null when none). */
  erpVoucherId?: number | null;
  /** Local voucher number, e.g. `JV-202611-001`. */
  erpVoucherNumber?: string | null;
  /** ERP `FM_GL_VOUCHER.VOUCHER_NO`, set once posted. */
  erpVoucherNo?: string | null;
  erpVoucherStatus?: "GENERATED" | "POSTED" | "FAILED" | null;
};

export type TaxInvoiceListPageableBody = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: {
    organizationId?: number;
    /** Polymorphic source filter — Lily `InvcTaxInvoiceEntityType` values. */
    entityType?:
      | "CUSTOMER_BOOKING"
      | "BOOKING_CONTRACT"
      | "SERVICE_OFFER"
      | "SERVICE_CONTRACT"
      | "RENTAL_CONTRACT"
      | "MAINTENANCE_TICKET"
      | "SMALL_SERVICE";
    entityId?: number;
    status?: string;
    taxInvoiceNumber?: string;
    customerName?: string;
    /** Case-insensitive OR match on invoice # and customer name. */
    search?: string;
    documentDateFrom?: string;
    documentDateTo?: string;
    /** Inclusive due-date range (YYYY-MM-DD). */
    dueDateFrom?: string;
    dueDateTo?: string;
    /** Server-side post-filter (max 2000 rows) — DUE_SOON or OVERDUE. */
    dueState?: "DUE_SOON" | "OVERDUE";
    recurringOnly?: boolean;
  };
};

export type TaxInvoiceStatusResponse = {
  id: number;
  status: string;
  paymentStatus?: TaxInvoicePaymentStatus | string | null;
  paidAt: string | null;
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

export type TaxInvoiceAutoDeleteResult = {
  deletedCount: number;
};

/** `GET /tax-invoices/{id}` — mirrors Lily `TaxInvoiceDetailDto`. */
export type TaxInvoiceDetail = {
  id: number;
  status: string | null;
  paymentStatus?: TaxInvoicePaymentStatus | string | null;
  totalPaid?: number | null;
  appliedCreditAmount?: number | null;
  remainingAmount?: number | null;
  billingDate?: string | null;
  organizationId: number | null;
  entityType?: string | null;
  entityId?: number | null;
  bookingId: number | null;
  seller: {
    logoUrl?: string | null;
    companyName?: string | null;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    taxId?: string | null;
    stampImageUrl?: string | null;
    signatureImageUrl?: string | null;
    signatoryName?: string | null;
    signatoryNameEn?: string | null;
  };
  customer: {
    name?: string | null;
    taxId?: string | null;
    address?: string | null;
    phone?: string | null;
    customerUserId?: number | null;
  };
  document: {
    documentTitleTh?: string | null;
    documentTitleEn?: string | null;
    documentDate?: string | null;
    dueDate?: string | null;
    billingDate?: string | null;
    taxInvoiceNumber?: string | null;
    documentLabel?: string | null;
    linkedBookingReference?: string | null;
    linkedBookingId?: string | null;
  };
  items: Array<{
    no?: number | null;
    description?: string | null;
    descriptionDetails?: string | null;
    note?: string | null;
    referenceInvoice?: string | null;
    quantity?: number | null;
    unit?: string | null;
    unitPrice?: number | string | null;
    amount?: number | string | null;
  }>;
  discount: number | string | null;
  discountEnabled?: boolean | null;
  vatEnabled?: boolean | null;
  vatPercent: number | string | null;
  subtotal: number | string | null;
  beforeVat: number | string | null;
  vatAmount: number | string | null;
  grandTotal: number | string | null;
  maintenanceTotalThb?: number | string | null;
  adminPayThb?: number | string | null;
  remarks: {
    withholdingTaxNoteTh?: string | null;
    withholdingTaxNoteEn?: string | null;
    paymentInstructionTh?: string | null;
    bankAccountDetails?: string | null;
  };
  signatures?: {
    customerDate?: string | null;
    receivedByDate?: string | null;
    accountantDate?: string | null;
    accountantSignatureImageUrl?: string | null;
    approvedByDate?: string | null;
    approvedBySignatureImageUrl?: string | null;
  };
  templateRevision?: string | null;
  /** Set when issued with the Super "force issue" override (stamp / e-sign missing). */
  forceIssuedAt?: string | null;
  forceIssuedBy?: number | null;
  paymentProvider?: string | null;
  payniTransactionId?: string | null;
  payniRedirectUrl?: string | null;
  paidAt?: string | null;
  paymentDate?: string | null;
  paymentDateDmy?: string | null;
};

export const TAX_INVOICE_STATUS_OPTIONS = [
  "DRAFT",
  "PENDING",
  "RECORDED",
  "REQUIRED_APPROVAL",
  "FINISHED_APPROVAL",
  "ISSUED",
  "PAYMENT_PENDING",
  "PAID",
  "CANCELLED",
  "REFUNDED",
  "FAILED",
] as const;

export type TaxInvoiceStatusValue = (typeof TAX_INVOICE_STATUS_OPTIONS)[number];

/** Short helper copy for status pickers (billing UI). */
export const TAX_INVOICE_STATUS_DESCRIPTIONS: Record<TaxInvoiceStatusValue, string> = {
  DRAFT: "Still being edited; not finalized for issue.",
  PENDING: "Waiting to be issued or internal billing workflow.",
  RECORDED:
    "Recorded for accounting & revenue; not yet issued to customer.",
  REQUIRED_APPROVAL: "Waiting for internal approval before it can be issued.",
  FINISHED_APPROVAL: "Internal approval completed; ready to issue.",
  PAYMENT_PENDING:
    "Customer submitted bank-transfer proof; awaiting admin approval.",
  ISSUED: "Invoice issued to the customer; payment may still be outstanding.",
  PAID: "Payment received; paid date is recorded when applicable.",
  CANCELLED: "Invoice voided and no longer valid.",
  REFUNDED: "Payment returned to the customer.",
  FAILED: "Issue or payment attempt did not complete successfully.",
};

export type TaxInvoiceImageNote = {
  id: number;
  taxInvoiceId: number;
  imageUrl?: string | null;
  note?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

/**
 * `GET /api/v1/billing/tax-invoices/{taxInvoiceId}/image-notes` (Lily).
 */
export async function getTaxInvoiceImageNotes(
  taxInvoiceId: number,
): Promise<TaxInvoiceImageNote[]> {
  const res = await lilyBillingClient.get<
    LilyBillingApiResponse<TaxInvoiceImageNote[]>
  >(`/tax-invoices/${taxInvoiceId}/image-notes`);
  const payload = res.data;
  if (!payload.success || !payload.data) {
    return [];
  }
  return payload.data;
}

/**
 * `POST /api/v1/billing/tax-invoices/{id}/image-notes` — at least one of `imageUrl` or `note`.
 */
export async function postTaxInvoiceImageNote(
  taxInvoiceId: number,
  body: { imageUrl?: string; note?: string },
): Promise<TaxInvoiceImageNote> {
  const res = await lilyBillingClient.post<
    LilyBillingApiResponse<TaxInvoiceImageNote>
  >(`/tax-invoices/${taxInvoiceId}/image-notes`, body);
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to save image / note");
  }
  return payload.data;
}

export type UpdateTaxInvoiceImageNoteBody = {
  imageUrl?: string;
  note?: string;
};

/**
 * `PUT /api/v1/billing/tax-invoices/{taxInvoiceId}/image-notes/{id}` — partial update; omit a field to leave it unchanged. Use `imageUrl: ""` to clear the image.
 */
export async function putTaxInvoiceImageNote(
  taxInvoiceId: number,
  rowId: number,
  body: UpdateTaxInvoiceImageNoteBody,
): Promise<TaxInvoiceImageNote> {
  const res = await lilyBillingClient.put<LilyBillingApiResponse<TaxInvoiceImageNote>>(
    `/tax-invoices/${taxInvoiceId}/image-notes/${rowId}`,
    body,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to update payment proof");
  }
  return payload.data;
}

/**
 * `DELETE /api/v1/billing/tax-invoices/{taxInvoiceId}/image-notes/{id}` — soft-delete (`is_enable = 0`).
 */
export async function deleteTaxInvoiceImageNote(
  taxInvoiceId: number,
  rowId: number,
): Promise<void> {
  const res = await lilyBillingClient.delete<LilyBillingApiResponse<unknown>>(
    `/tax-invoices/${taxInvoiceId}/image-notes/${rowId}`,
  );
  const payload = res.data;
  if (!payload.success) {
    throw new Error(payload.message || "Failed to delete payment proof");
  }
}

/**
 * `POST /api/v1/billing/tax-invoices/pageable` (Lily).
 */
export async function postTaxInvoicesPageable(
  body: TaxInvoiceListPageableBody,
): Promise<{
  data: TaxInvoiceListItem[];
  meta: LilyBillingPageMeta | null;
}> {
  const res = await lilyBillingClient.post<
    LilyBillingApiResponse<TaxInvoiceListItem[]>
  >("/tax-invoices/pageable", {
    pageNumber: body.pageNumber ?? 1,
    pageSize: body.pageSize ?? 30,
    sortBy: body.sortBy ?? "documentDate",
    sortOrder: body.sortOrder ?? "DESC",
    filter: body.filter ?? {},
  });
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load tax invoices");
  }
  return { data: payload.data, meta: (payload.meta as LilyBillingPageMeta) ?? null };
}

/**
 * `PATCH /api/v1/billing/tax-invoices/{id}/status` (Lily).
 */
export async function patchTaxInvoiceStatus(
  id: number,
  status: TaxInvoiceStatusValue,
  options?: {
    /** ISSUED without company stamp / e-sign; server verifies the force-issue permission. */
    forceIssue?: boolean;
  },
): Promise<TaxInvoiceStatusResponse> {
  const res = await lilyBillingClient.patch<
    LilyBillingApiResponse<TaxInvoiceStatusResponse>
  >(`/tax-invoices/${id}/status`, {
    status,
    ...(options?.forceIssue ? { forceIssue: true } : {}),
  });
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to update status");
  }
  return payload.data;
}

/**
 * `GET /api/v1/billing/tax-invoices/{id}` (Lily) — full document for read-only view.
 */
export async function getTaxInvoiceById(id: number): Promise<TaxInvoiceDetail> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<TaxInvoiceDetail>>(
    `/tax-invoices/${id}`,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load tax invoice");
  }
  return payload.data;
}

/**
 * `GET /api/v1/billing/tax-invoices/{id}/pdf` — opens a browser download (raw PDF, not JSON envelope).
 */
export async function downloadTaxInvoicePdf(invoiceId: number): Promise<void> {
  const res = await lilyBillingClient.get<Blob>(`/tax-invoices/${invoiceId}/pdf`, {
    responseType: "blob",
    /** Default axios `Accept: application/json` makes Spring return 406 for `produces=application/pdf`. */
    headers: {
      Accept: "application/pdf",
    },
  });
  const blob = res.data;
  const dispositionRaw = res.headers["content-disposition"] ?? res.headers["Content-Disposition"];
  const disposition = Array.isArray(dispositionRaw) ? dispositionRaw[0] : dispositionRaw;
  let filename = `tax-invoice-${invoiceId}.pdf`;
  if (typeof disposition === "string") {
    const m =
      /filename\*=UTF-8''([^;]+)|filename="([^"]+)"|filename=([^;]+)/i.exec(disposition);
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
 * `POST /api/v1/billing/tax-invoices/summary` (Lily) — optional filter matches list scoping (excluding status).
 */
export async function postTaxInvoiceSummary(body: {
  filter?: TaxInvoiceListPageableBody["filter"];
}): Promise<TaxInvoiceSummary> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<TaxInvoiceSummary>>(
    "/tax-invoices/summary",
    body ?? {},
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load invoice summary");
  }
  return payload.data;
}

/**
 * `DELETE /api/v1/billing/tax-invoices/auto-prefixed` — soft-delete all invoices whose number starts with AUTO.
 */
export async function deleteAutoPrefixedTaxInvoices(): Promise<TaxInvoiceAutoDeleteResult> {
  const res = await lilyBillingClient.delete<LilyBillingApiResponse<TaxInvoiceAutoDeleteResult>>(
    "/tax-invoices/auto-prefixed",
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to delete auto-generated invoices");
  }
  return payload.data;
}

export type RecordTaxInvoicePaymentRequest = {
  amount: number;
  paymentDate: string; // YYYY-MM-DD
  paymentMethod?: string;
  referenceNumber?: string;
  notes?: string;
  autoMarkPaid?: boolean;
};

export type InvcTrxDto = {
  id: number;
  taxInvoiceId: number;
  amount: number;
  paymentDate: string;
  paymentMethod?: string | null;
  referenceNumber?: string | null;
  notes?: string | null;
  status: string;
  createdAt: string;
  receiptId?: number | null;
  receiptNumber?: string | null;
  customerReceiptId?: number | null;
  customerReceiptNumber?: string | null;
};

export type TaxInvoicePaymentResponse = {
  invoice: TaxInvoiceStatusResponse;
  transaction: InvcTrxDto;
  repaymentScheduleId?: number | null;
  repaymentScheduleStatus?: string | null;
  paymentStatus: TaxInvoicePaymentStatus | string;
  grandTotal: number;
  totalPaid: number;
  remainingAmount: number;
  fullyPaid: boolean;
};

/**
 * `POST /api/v1/billing/tax-invoices/{id}/pay` — records payment transaction (TRX), marks invoice and repayment schedule PAID.
 */
export async function recordTaxInvoicePayment(
  id: number,
  body: RecordTaxInvoicePaymentRequest,
): Promise<TaxInvoicePaymentResponse> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<TaxInvoicePaymentResponse>>(
    `/tax-invoices/${id}/pay`,
    body,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to record payment");
  }
  return payload.data;
}

/**
 * `GET /api/v1/billing/tax-invoices/{id}/transactions` — lists payment transactions (TRX) for tax invoice.
 */
export async function getTaxInvoiceTransactions(id: number): Promise<InvcTrxDto[]> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<InvcTrxDto[]>>(
    `/tax-invoices/${id}/transactions`,
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load transactions");
  }
  return payload.data;
}

/**
 * `GET /api/v1/billing/tax-invoices/next-number` — dynamic sequence number (e.g. IV202610-0024).
 */
export async function getNextInvoiceNumber(date?: string): Promise<string> {
  const res = await lilyBillingClient.get<
    LilyBillingApiResponse<string | { taxInvoiceNumber?: string }>
  >(`/tax-invoices/next-number`, { params: date ? { date } : undefined });
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to get next invoice number");
  }
  if (typeof payload.data === "object" && payload.data !== null && "taxInvoiceNumber" in payload.data) {
    return String(payload.data.taxInvoiceNumber ?? "");
  }
  return typeof payload.data === "string" ? payload.data : String(payload.data);
}

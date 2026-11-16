import { lilyBillingClient } from "@/shared/api/lily-billing-client";
import type { LilyBillingApiResponse } from "@/shared/api/lily-tax-invoice-api";

export type MemoType = "CREDIT" | "DEBIT";
export type MemoStatus = "DRAFT" | "ISSUED" | "CANCELLED";
export type MemoSettlementMode = "REFUND" | "CARRY_FORWARD";
export type MemoSettlementStatus = "UNPAID" | "PARTIAL" | "SETTLED";

export type MemoLine = {
  id?: number | null;
  lineNo?: number | null;
  description?: string | null;
  referenceInvoiceLineId?: number | null;
  quantity?: number | string | null;
  unit?: string | null;
  unitPrice?: number | string | null;
  amount?: number | string | null;
};

export type MemoCreditApplication = {
  id: number;
  taxInvoiceId: number | null;
  taxInvoiceNumber: string | null;
  amount: number | string | null;
  appliedDate: string | null;
  notes: string | null;
};

export type MemoSettlement = {
  id: number;
  amount: number | string | null;
  paymentDate: string | null;
  paymentMethod: string | null;
  referenceNumber: string | null;
  notes: string | null;
  trxKind: string | null;
  status: string | null;
};

export type MemoDetail = {
  id: number;
  memoType: MemoType | null;
  memoNumber: string | null;
  status: MemoStatus | string | null;
  memoDate: string | null;
  taxInvoiceId: number | null;
  taxInvoiceNumber: string | null;
  receiptId: number | null;
  receiptNumber: string | null;
  originalDocumentDate: string | null;
  originalGrandTotal: number | string | null;
  correctAmount: number | string | null;
  settlementMode: MemoSettlementMode | string | null;
  settlementStatus: MemoSettlementStatus | string | null;
  reasonCode: string | null;
  reasonText: string | null;
  vatEnabled: boolean | null;
  vatPercent: number | string | null;
  subtotal: number | string | null;
  vatAmount: number | string | null;
  grandTotal: number | string | null;
  customerName: string | null;
  sellerCompanyName: string | null;
  settledAmount: number | string | null;
  remainingSettlement: number | string | null;
  appliedCredit: number | string | null;
  availableCredit: number | string | null;
  issuedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  lines: MemoLine[];
  applications: MemoCreditApplication[];
  settlements: MemoSettlement[];
};

export type MemoListItem = {
  id: number;
  memoType: MemoType | null;
  memoNumber: string | null;
  status: string | null;
  memoDate: string | null;
  taxInvoiceId: number | null;
  taxInvoiceNumber: string | null;
  customerName: string | null;
  settlementMode: string | null;
  settlementStatus: string | null;
  grandTotal: number | string | null;
};

export type MemoPrefill = {
  taxInvoiceId: number;
  taxInvoiceNumber: string | null;
  originalDocumentDate: string | null;
  originalGrandTotal: number | string | null;
  issuedCreditTotal: number | string | null;
  remainingCreditable: number | string | null;
  vatEnabled: boolean | null;
  vatPercent: number | string | null;
  receiptId: number | null;
  receiptNumber: string | null;
  customerName: string | null;
  sellerCompanyName: string | null;
  memoType: MemoType;
  lines: MemoLine[];
};

export type MemoSaveBody = {
  draftId?: number | null;
  taxInvoiceId: number;
  memoType: MemoType;
  memoDate?: string | null;
  settlementMode?: MemoSettlementMode | null;
  reasonCode?: string | null;
  reasonText?: string | null;
  vatEnabled?: boolean | null;
  vatPercent?: number | null;
  lines: Array<{
    lineNo?: number | null;
    description?: string | null;
    referenceInvoiceLineId?: number | null;
    quantity?: number | null;
    unit?: string | null;
    unitPrice?: number | null;
  }>;
};

function unwrap<T>(payload: LilyBillingApiResponse<T>, fallback: string): T {
  if (!payload.success || payload.data == null) {
    throw new Error(payload.message || fallback);
  }
  return payload.data;
}

export async function prefillMemo(taxInvoiceId: number, memoType: MemoType): Promise<MemoPrefill> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<MemoPrefill>>("/memos/prefill", {
    params: { taxInvoiceId, memoType },
  });
  return unwrap(res.data, "Could not prefill memo");
}

export async function getMemo(id: number): Promise<MemoDetail> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<MemoDetail>>(`/memos/${id}`);
  return unwrap(res.data, "Could not load memo");
}

export async function listMemosByInvoice(taxInvoiceId: number): Promise<MemoListItem[]> {
  const res = await lilyBillingClient.get<LilyBillingApiResponse<MemoListItem[]>>(
    `/memos/by-invoice/${taxInvoiceId}`,
  );
  return unwrap(res.data, "Could not load memos") ?? [];
}

export async function pageMemos(body: {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: {
    memoType?: MemoType;
    status?: MemoStatus;
    search?: string;
  };
}): Promise<{ rows: MemoListItem[]; total: number }> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<MemoListItem[]>>(
    "/memos/pageable",
    body,
  );
  const rows = unwrap(res.data, "Could not load memos");
  const total = res.data.meta?.totalElements ?? rows.length;
  return { rows, total };
}

export async function saveMemoDraft(body: MemoSaveBody): Promise<MemoDetail> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<MemoDetail>>("/memos/draft", body);
  return unwrap(res.data, "Could not save draft");
}

export async function issueMemo(body: MemoSaveBody): Promise<MemoDetail> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<MemoDetail>>("/memos/issue", body);
  return unwrap(res.data, "Could not issue memo");
}

export async function cancelMemo(id: number, reason?: string): Promise<MemoDetail> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<MemoDetail>>(`/memos/${id}/cancel`, {
    reason: reason ?? null,
  });
  return unwrap(res.data, "Could not cancel memo");
}

export async function applyMemoCredit(
  id: number,
  body: { taxInvoiceId: number; amount: number; notes?: string; autoMarkPaid?: boolean },
): Promise<MemoDetail> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<MemoDetail>>(
    `/memos/${id}/apply-credit`,
    body,
  );
  return unwrap(res.data, "Could not apply credit");
}

export async function recordMemoSettlement(
  id: number,
  body: { amount: number; paymentDate: string; paymentMethod?: string; referenceNumber?: string; notes?: string },
): Promise<MemoDetail> {
  const res = await lilyBillingClient.post<LilyBillingApiResponse<MemoDetail>>(
    `/memos/${id}/settlements`,
    body,
  );
  return unwrap(res.data, "Could not record settlement");
}

export async function downloadMemoPdf(id: number, memoNumber?: string | null): Promise<void> {
  const res = await lilyBillingClient.get<Blob>(`/memos/${id}/pdf`, {
    responseType: "blob",
    headers: { Accept: "application/pdf" },
  });
  const url = URL.createObjectURL(res.data);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${memoNumber || `memo-${id}`}.pdf`;
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function moneyNumber(value: number | string | null | undefined): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function formatThb(value: number | string | null | undefined): string {
  return moneyNumber(value).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Lily tax invoice vs combined invoice+receipt document (fixed titles per flow). */
export type TaxInvoiceDocumentKind = "invoice" | "receipt";

export const TAX_INVOICE_ONLY_TITLE_EN = "ORIGINAL INVOICE";

export const TAX_INVOICE_RECEIPT_TITLE_EN = "ORIGINAL TAX INVOICE & RECEIPT";

/** Thai pair for {@link TAX_INVOICE_ONLY_TITLE_EN} (invoice, not tax invoice). */
export const TAX_INVOICE_ONLY_TITLE_TH = "ต้นฉบับใบแจ้งหนี้";

export const TAX_INVOICE_RECEIPT_TITLE_TH = "ต้นฉบับใบกำกับภาษี/ใบเสร็จรับเงิน";

export const TAX_INVOICE_COPY_TITLE_EN = "COPY INVOICE";

export const TAX_INVOICE_RECEIPT_COPY_TITLE_EN = "COPY TAX INVOICE & RECEIPT";

export const TAX_INVOICE_COPY_TITLE_TH = "สำเนาใบแจ้งหนี้";

export const TAX_INVOICE_RECEIPT_COPY_TITLE_TH = "สำเนาใบกำกับภาษี/ใบเสร็จรับเงิน";

const INVOICE_AND_RECEIPT_TITLE_TH = "ต้นฉบับใบแจ้งหนี้/ใบเสร็จรับเงิน";

/** Align stored Thai with English for known invoice titles. */
export function documentTitleThMatchingEnglish(
  documentTitleEn: string | null | undefined,
  documentTitleTh?: string | null,
): string {
  const en = (documentTitleEn ?? "").trim().toUpperCase().replace(/\s+/g, " ");
  const th = (documentTitleTh ?? "").trim();
  if (
    en === "ORIGINAL INVOICE" ||
    en === "INVOICE" ||
    en === "COPY INVOICE"
  ) {
    return en.startsWith("COPY")
      ? TAX_INVOICE_COPY_TITLE_TH
      : TAX_INVOICE_ONLY_TITLE_TH;
  }
  if (
    en === "ORIGINAL INVOICE & RECEIPT" ||
    en === "ORIGINAL INVOICE&RECEIPT"
  ) {
    return INVOICE_AND_RECEIPT_TITLE_TH;
  }
  if (en === "COPY INVOICE & RECEIPT" || en === "COPY INVOICE&RECEIPT") {
    return "สำเนาใบแจ้งหนี้/ใบเสร็จรับเงิน";
  }
  return th;
}

/** Print copies: ต้นฉบับ → สำเนา, ORIGINAL → COPY. */
export function toPrintedCopyDocumentTitle(title: string): string {
  return title.replace(/ต้นฉบับ/g, "สำเนา").replace(/ORIGINAL/gi, "COPY");
}

export function isReceiptDocumentTitle(
  documentTitleEn: string | null | undefined,
): boolean {
  const t = (documentTitleEn ?? "").trim().toUpperCase();
  if (!t) return false;
  if (
    t === TAX_INVOICE_ONLY_TITLE_EN.toUpperCase() ||
    t === "ORIGINAL INVOICE" ||
    t === "INVOICE" ||
    t === "ORIGINAL INVOICE & RECEIPT" ||
    t === "ORIGINAL INVOICE&RECEIPT"
  ) {
    return false;
  }
  return (
    t === TAX_INVOICE_RECEIPT_TITLE_EN.toUpperCase() ||
    t.includes("TAX INVOICE") ||
    t.includes("RECEIPT")
  );
}

export function taxInvoiceTitlesForKind(kind: TaxInvoiceDocumentKind): {
  documentTitleTh: string;
  documentTitleEn: string;
} {
  return kind === "receipt"
    ? {
        documentTitleTh: TAX_INVOICE_RECEIPT_TITLE_TH,
        documentTitleEn: TAX_INVOICE_RECEIPT_TITLE_EN,
      }
    : {
        documentTitleTh: TAX_INVOICE_ONLY_TITLE_TH,
        documentTitleEn: TAX_INVOICE_ONLY_TITLE_EN,
      };
}

/** Clear “Received by” for invoice-only documents; preserve user/API document titles. */
export function applyInvoiceSignatureDefaults<
  T extends {
    signatures: { receivedByDate?: string };
  },
>(values: T, kind: TaxInvoiceDocumentKind): T {
  return {
    ...values,
    signatures: {
      ...values.signatures,
      receivedByDate:
        kind === "receipt" ? (values.signatures.receivedByDate ?? "") : "",
    },
  };
}

/** @deprecated Use {@link applyInvoiceSignatureDefaults} — kept for callers that still import the old name. */
export function applyLockedDocumentTitles<
  T extends {
    document: { documentTitleTh: string; documentTitleEn: string };
    signatures: { receivedByDate?: string; approvedByDate?: string };
  },
>(values: T, kind: TaxInvoiceDocumentKind): T {
  return applyInvoiceSignatureDefaults(values, kind);
}

/** Wizard URL for an editable draft — receipt vs invoice editor. */
export function taxInvoiceDraftEditorPath(row: {
  id: number;
  documentTitleEn?: string | null;
}): string {
  const q = new URLSearchParams({ draftId: String(row.id) }).toString();
  return isReceiptDocumentTitle(row.documentTitleEn)
    ? `/billing/receipt/new?${q}`
    : `/billing/tax-invoice/new?${q}`;
}

/** Editor URL for an existing receipt snapshot. */
export function taxReceiptEditorPath(receiptId: number): string {
  return `/billing/receipt/new?receiptId=${receiptId}`;
}

import type { FieldErrors, Path } from "react-hook-form";

import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";

function friendlyTaxInvoicePath(path: string): string {
  const itemMatch = /^items\.(\d+)\.(\w+)$/.exec(path);
  if (itemMatch) {
    const row = Number(itemMatch[1]) + 1;
    const field = itemMatch[2];
    return `Line item ${row} (${field})`;
  }

  const labels: Record<string, string> = {
    entityType: "Invoice source — type",
    entityId: "Invoice source — id",
    "seller.companyName": "Seller — Company name",
    "seller.address": "Seller — Address",
    "seller.taxId": "Seller — Tax ID",
    "seller.phone": "Seller — Phone",
    "seller.email": "Seller — Email",
    "seller.signatoryTitle": "Seller — Signatory title",
    "seller.signatoryName": "Seller — Signatory (Thai)",
    "seller.signatoryNameEn": "Seller — Signatory (English)",
    "customer.customerUserId": "Customer — Linked user",
    "customer.name": "Customer — Legal name",
    "customer.taxId": "Customer — Tax ID",
    "customer.address": "Customer — Address",
    "customer.phone": "Customer — Phone",
    "document.documentTitleTh": "Document — Title (Thai)",
    "document.documentTitleEn": "Document — Title (English)",
    "document.documentDate": "Document — Date",
    "document.taxInvoiceNumber": "Document — Tax invoice number",
    "document.linkedBookingReference": "Document — Booking reference",
    "document.linkedBookingId": "Document — Booking id",
    "remarks.withholdingTaxNoteTh": "Remarks — Withholding (Thai)",
    "remarks.withholdingTaxNoteEn": "Remarks — Withholding (English)",
    "remarks.paymentInstructionTh": "Remarks — Payment instruction",
    "remarks.bankAccountDetails": "Remarks — Bank details",
    "signatures.customerDate": "Signatures — Customer date",
    "signatures.receivedByDate": "Signatures — Received by date",
    "signatures.accountantDate": "Signatures — Accountant date",
    "signatures.approvedByDate": "Signatures — Approved by date",
    templateRevision: "Template revision",
    discount: "Totals — Discount",
    discountKind: "Totals — Discount type",
    discountPercentage: "Totals — Discount %",
    vatEnabled: "Totals — Apply VAT",
    vatPercent: "Totals — VAT %",
    subtotal: "Totals — Subtotal",
    beforeVat: "Totals — Before VAT",
    vatAmount: "Totals — VAT amount",
    grandTotal: "Totals — Grand total",
    maintenanceBreakdown: "Maintenance breakdown",
  };

  return labels[path] ?? path.replace(/\./g, " → ");
}

function walkFieldErrors(
  node: unknown,
  path: string,
  onLeaf: (fieldPath: string, message: string) => void,
): void {
  if (!node || typeof node !== "object") return;
  const obj = node as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message.trim() !== "") {
    onLeaf(path, obj.message);
    return;
  }
  for (const key of Object.keys(obj)) {
    if (key === "ref" || key === "type" || key === "root") continue;
    const next = path ? `${path}.${key}` : key;
    walkFieldErrors(obj[key], next, onLeaf);
  }
}

/** Human-readable lines for dialog / toast when submit validation fails. */
export function formatTaxInvoiceValidationIssues(
  errors: FieldErrors<TaxInvoiceFormValues>,
): string[] {
  const lines: string[] = [];
  walkFieldErrors(errors, "", (fieldPath, message) => {
    lines.push(`${friendlyTaxInvoicePath(fieldPath)}: ${message}`);
  });
  return lines;
}

function firstErrorPathRecursive(errors: unknown, prefix: string): string | null {
  if (!errors || typeof errors !== "object") return null;
  const obj = errors as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message.trim() !== "") {
    return prefix || null;
  }
  for (const key of Object.keys(obj)) {
    if (key === "ref" || key === "type" || key === "root") continue;
    const next = prefix ? `${prefix}.${key}` : key;
    const found = firstErrorPathRecursive(obj[key], next);
    if (found) return found;
  }
  return null;
}

export function getFirstTaxInvoiceErrorPath(
  errors: FieldErrors<TaxInvoiceFormValues>,
): Path<TaxInvoiceFormValues> | null {
  const raw = firstErrorPathRecursive(errors, "");
  return (raw ?? null) as Path<TaxInvoiceFormValues> | null;
}

/** Accordion `value` to open for a RHF field path (matches TaxInvoiceFormPage sections). */
export function accordionKeyForTaxInvoiceFieldPath(fieldPath: string): string {
  if (fieldPath.startsWith("seller")) {
    return "seller";
  }
  if (fieldPath.startsWith("customer.")) return "customer";
  if (
    fieldPath.startsWith("document.") ||
    fieldPath.startsWith("entityType") ||
    fieldPath.startsWith("entityId")
  ) {
    return "document";
  }
  if (fieldPath.startsWith("items")) return "lines";
  if (
    fieldPath.startsWith("discount") ||
    fieldPath.startsWith("vatEnabled") ||
    fieldPath.startsWith("vatPercent") ||
    fieldPath.startsWith("subtotal") ||
    fieldPath.startsWith("beforeVat") ||
    fieldPath.startsWith("vatAmount") ||
    fieldPath.startsWith("grandTotal") ||
    fieldPath.startsWith("maintenanceBreakdown")
  ) {
    return "totals";
  }
  if (fieldPath.startsWith("remarks") || fieldPath.startsWith("signatures")) {
    return "remarks";
  }
  if (fieldPath.startsWith("templateRevision")) return "template";
  return "seller";
}

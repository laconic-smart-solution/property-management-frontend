import type { TaxInvoiceDetail } from "@/shared/api/lily-tax-invoice-api";
import type { InvoiceFormValues } from "./invoice-form.schema";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";

export type InvoiceIssueDocumentValues =
  | TaxInvoiceFormValues
  | InvoiceFormValues;

export type InvoiceIssueRequirementGap = {
  /** Form field path to focus / open accordion */
  fieldPath: string;
  /** Human-readable line for the modal */
  message: string;
};

function hasImage(
  url: string | null | undefined,
  file: File | null | undefined,
): boolean {
  if (file instanceof File) {
    return true;
  }
  return Boolean(url?.trim());
}

/**
 * Same stamp + e-sign rule for an already-saved document (status change to ISSUED).
 * Fix by editing the document, or force issue with the Super permission.
 */
export function getTaxInvoiceDetailIssueGaps(
  detail: Pick<TaxInvoiceDetail, "seller" | "signatures">,
): string[] {
  const lines: string[] = [];
  const seller = detail.seller;
  const sig = detail.signatures;
  if (!seller?.stampImageUrl?.trim()) {
    lines.push("Company stamp — add a stamp on the Seller section");
  }
  const hasAnySign =
    Boolean(seller?.signatureImageUrl?.trim()) ||
    Boolean(sig?.accountantSignatureImageUrl?.trim()) ||
    Boolean(sig?.approvedBySignatureImageUrl?.trim());
  if (!hasAnySign) {
    lines.push(
      "E-sign — add an authorized signature (Seller) or sign Accountant / Approved by",
    );
  }
  return lines;
}

/**
 * Stamp + e-sign must be present before Review & issue / generate receipt.
 * E-sign = seller authorized signature, accountant e-sign, or approved-by e-sign.
 */
export function getInvoiceIssueRequirementGaps(
  values: InvoiceIssueDocumentValues,
): InvoiceIssueRequirementGap[] {
  const gaps: InvoiceIssueRequirementGap[] = [];
  const seller = values.seller;
  const signatures = values.signatures;

  if (!hasImage(seller.stampImageUrl, seller.stampFile)) {
    gaps.push({
      fieldPath: "seller.stampImageUrl",
      message: "Company stamp — upload a stamp on the Seller section",
    });
  }

  const hasSellerSign = hasImage(
    seller.signatureImageUrl,
    seller.signatureFile,
  );
  const hasAccountantSign = Boolean(
    signatures.accountantSignatureImageUrl?.trim(),
  );
  const hasApprovedBySign = Boolean(
    signatures.approvedBySignatureImageUrl?.trim(),
  );

  if (!hasSellerSign && !hasAccountantSign && !hasApprovedBySign) {
    gaps.push({
      fieldPath: "seller.signatureImageUrl",
      message:
        "E-sign — add an authorized signature (Seller) or sign Accountant / Approved by",
    });
  }

  return gaps;
}

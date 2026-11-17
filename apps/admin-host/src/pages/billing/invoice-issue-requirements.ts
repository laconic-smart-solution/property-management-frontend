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

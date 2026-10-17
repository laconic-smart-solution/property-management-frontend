import type { FieldPath } from "react-hook-form";

import { taxInvoiceFormSchema, type TaxInvoiceFormValues } from "./tax-invoice-form.schema";

export const TAX_INVOICE_STEP_META: { title: string; description: string }[] = [
  {
    title: "Seller",
    description: "Company header, contact, and stamp / signatory",
  },
  {
    title: "Customer",
    description: "Buyer (customer) details",
  },
  {
    title: "Document",
    description: "Titles, document date, tax invoice number, and footer",
  },
  {
    title: "Line items",
    description: "Service or product lines and reference invoice",
  },
  {
    title: "Totals & VAT",
    description: "Discount, VAT, and calculated totals in THB",
  },
  {
    title: "Remarks & signatures",
    description:
      "Required: withholding / bank notes, all signature dates, template revision",
  },
];

/** Field paths to validate with `form.trigger` before leaving each step. */
export const TAX_INVOICE_STEP_FIELD_PATHS: readonly FieldPath<TaxInvoiceFormValues>[][] = [
  [
    "seller.logoUrl",
    "seller.companyName",
    "seller.address",
    "seller.phone",
    "seller.email",
    "seller.taxId",
    "seller.stampImageUrl",
    "seller.signatoryTitle",
    "seller.signatoryName",
    "seller.signatoryNameEn",
  ],
  [
    "customer.customerUserId",
    "customer.name",
    "customer.taxId",
    "customer.address",
    "customer.phone",
  ],
  [
    "entityType",
    "entityId",
    "document.documentTitleTh",
    "document.documentTitleEn",
    "document.documentDate",
    "document.dueDate",
    "document.taxInvoiceNumber",
    "document.documentLabel",
    "document.linkedBookingReference",
    "document.linkedBookingId",
  ],
  ["items"],
  ["discount", "discountKind", "discountPercentage", "vatEnabled", "vatPercent", "subtotal", "beforeVat", "vatAmount", "grandTotal"],
  [
    "remarks",
    "signatures",
    "templateRevision",
  ],
] as const;

/** 1-based step numbers that currently fail full-form Zod validation (for stepper badges). */
export function getTaxInvoiceStepsWithValidationErrors(values: TaxInvoiceFormValues): Set<number> {
  const parsed = taxInvoiceFormSchema.safeParse(values);
  if (parsed.success) {
    return new Set();
  }
  const bad = new Set<number>();
  for (const issue of parsed.error.issues) {
    const pathStr = issue.path.length ? issue.path.join(".") : "";
    if (!pathStr) {
      continue;
    }
    for (let i = 0; i < TAX_INVOICE_STEP_FIELD_PATHS.length; i++) {
      if (pathBelongsToTaxInvoiceStep(pathStr, i)) {
        bad.add(i + 1);
        break;
      }
    }
  }
  return bad;
}

function pathBelongsToTaxInvoiceStep(pathStr: string, stepIndex: number): boolean {
  const stepPaths = TAX_INVOICE_STEP_FIELD_PATHS[stepIndex] as string[];
  const roots = [...new Set(stepPaths.map((p) => p.split(".")[0]))];
  return roots.some((root) => pathStr === root || pathStr.startsWith(`${root}.`));
}

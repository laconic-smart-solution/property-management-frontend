import type { FieldPath } from "react-hook-form";

import { invoiceFormSchema, type InvoiceFormValues } from "./invoice-form.schema";

export const INVOICE_STEP_META: { title: string; description: string }[] = [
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
    description: "Titles, document date, invoice number, and footer",
  },
  {
    title: "Line items",
    description: "Service or product lines",
  },
  {
    title: "Totals & VAT",
    description: "Discount, VAT, and calculated totals in THB",
  },
  {
    title: "Remarks & signatures",
    description:
      "Required: withholding / bank notes, signature dates, template revision",
  },
];

export const INVOICE_STEP_FIELD_PATHS: readonly FieldPath<InvoiceFormValues>[][] = [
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

export function getInvoiceStepsWithValidationErrors(values: InvoiceFormValues): Set<number> {
  const parsed = invoiceFormSchema.safeParse(values);
  if (parsed.success) {
    return new Set();
  }
  const bad = new Set<number>();
  for (const issue of parsed.error.issues) {
    const pathStr = issue.path.length ? issue.path.join(".") : "";
    if (!pathStr) {
      continue;
    }
    for (let i = 0; i < INVOICE_STEP_FIELD_PATHS.length; i++) {
      if (pathBelongsToInvoiceStep(pathStr, i)) {
        bad.add(i + 1);
        break;
      }
    }
  }
  return bad;
}

function pathBelongsToInvoiceStep(pathStr: string, stepIndex: number): boolean {
  const stepPaths = INVOICE_STEP_FIELD_PATHS[stepIndex] as string[];
  const roots = [...new Set(stepPaths.map((p) => p.split(".")[0]))];
  return roots.some((root) => pathStr === root || pathStr.startsWith(`${root}.`));
}

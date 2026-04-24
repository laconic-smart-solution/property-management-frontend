import type { FieldPath } from "react-hook-form";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";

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
    description: "Titles, document date, and tax invoice number",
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
    description: "Withholding / bank notes, signature dates, footer",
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
    "seller.signatoryName",
    "seller.signatoryNameEn",
  ],
  ["customer.name", "customer.taxId", "customer.address", "customer.phone"],
  [
    "document.documentTitleTh",
    "document.documentTitleEn",
    "document.documentDate",
    "document.taxInvoiceNumber",
    "document.documentLabel",
    "document.linkedBookingReference",
    "document.linkedBookingId",
  ],
  ["items"],
  ["discount", "vatPercent", "subtotal", "beforeVat", "vatAmount", "grandTotal"],
  [
    "remarks",
    "signatures",
    "templateRevision",
  ],
] as const;

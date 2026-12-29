import type { InvcTrxDto } from "@/shared/api/lily-tax-invoice-api";
import { taxInvoiceTitlesForKind } from "./tax-invoice-document-kind";

/**
 * Two receipt documents share the same dialog, form and detail page:
 * `tax` = Generate Receipt (Tax Invoice), `customer` = Generate Receipt.
 * They are stored in separate tables and numbered separately; what differs between them belongs here.
 */
export type ReceiptVariantId = "tax" | "customer";

export type ReceiptVariant = {
  id: ReceiptVariantId;
  generateLabel: string;
  /** Path under `/api/v1/billing`. */
  apiPath: string;
  editorPath: string;
  detailPath: string;
  numberPrefix: string;
  /** Titles printed on the document. */
  titles: { documentTitleTh: string; documentTitleEn: string };
  /** The receipt already generated for a payment, if any. */
  receiptOf: (
    trx: InvcTrxDto,
  ) => { id: number; number?: string | null } | null;
};

export const RECEIPT_VARIANTS: Record<ReceiptVariantId, ReceiptVariant> = {
  tax: {
    id: "tax",
    generateLabel: "Generate Receipt (Tax Invoice)",
    apiPath: "/receipts",
    editorPath: "/billing/receipt/new",
    detailPath: "/billing/generated-receipt",
    numberPrefix: "",
    titles: taxInvoiceTitlesForKind("receipt"),
    receiptOf: (trx) =>
      trx.receiptId ? { id: trx.receiptId, number: trx.receiptNumber } : null,
  },
  customer: {
    id: "customer",
    generateLabel: "Generate Receipt",
    apiPath: "/customer-receipts",
    editorPath: "/billing/customer-receipt/new",
    detailPath: "/billing/generated-customer-receipt",
    numberPrefix: "RC",
    titles: {
      documentTitleTh: "ใบเสร็จรับเงิน",
      documentTitleEn: "Receipt",
    },
    receiptOf: (trx) =>
      trx.customerReceiptId
        ? { id: trx.customerReceiptId, number: trx.customerReceiptNumber }
        : null,
  },
};

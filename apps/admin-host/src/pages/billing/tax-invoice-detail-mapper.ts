import type { TaxInvoiceDetail } from "@/shared/api/lily-tax-invoice-api";
import { getTaxInvoiceFormDefaults } from "@/pages/billing/tax-invoice-form.defaults";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import { isTaxInvoiceEntityType, type TaxInvoiceEntityType } from "@/pages/billing/tax-invoice-entity";
import {
  applyLockedDocumentTitles,
  isReceiptDocumentTitle,
  type TaxInvoiceDocumentKind,
} from "@/pages/billing/tax-invoice-document-kind";

function str(v: unknown): string {
  if (v == null) return "";
  return String(v).trim();
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "") {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }
  return fallback;
}

/** 13-digit placeholder for missing tax id so preview layout works. */
function ensureThaiTaxId(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length === 13) return d;
  return "0000000000000";
}

function validEmailOrEmpty(s: string): string {
  const t = s.trim();
  if (!t) return "";
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return t;
  return "";
}

const DMY = /^\d{2}\/\d{2}\/\d{4}$/;

function isDmy(raw: string): boolean {
  return DMY.test(raw.trim());
}

/**
 * Maps Lily `TaxInvoiceDetailDto` to {@link TaxInvoiceFormValues} for {@link InvoicePreview} (read-only).
 */
export function mapTaxInvoiceDetailToFormValues(detail: TaxInvoiceDetail): TaxInvoiceFormValues {
  const resolvedEntityType: TaxInvoiceEntityType =
    detail.entityType != null && isTaxInvoiceEntityType(detail.entityType)
      ? detail.entityType
      : detail.bookingId != null && detail.bookingId > 0
        ? "CUSTOMER_BOOKING"
        : "CUSTOMER_BOOKING";
  const resolvedEntityId =
    detail.entityId != null && detail.entityId > 0
      ? detail.entityId
      : detail.bookingId != null && detail.bookingId > 0
        ? detail.bookingId
        : 0;

  const docKind: TaxInvoiceDocumentKind = isReceiptDocumentTitle(
    str(detail.document?.documentTitleEn),
  )
    ? "receipt"
    : "invoice";

  const defaults = getTaxInvoiceFormDefaults({
    entityType: resolvedEntityType,
    entityId: resolvedEntityId > 0 ? resolvedEntityId : undefined,
    documentKind: docKind,
  });

  const seller = {
    logoUrl: str(detail.seller?.logoUrl),
    companyName: str(detail.seller?.companyName) || "—",
    address: str(detail.seller?.address) || "—",
    phone: str(detail.seller?.phone),
    email: validEmailOrEmpty(str(detail.seller?.email)),
    taxId: ensureThaiTaxId(str(detail.seller?.taxId)),
    stampImageUrl: str(detail.seller?.stampImageUrl),
    signatoryName: str(detail.seller?.signatoryName) || "—",
    signatoryNameEn: str(detail.seller?.signatoryNameEn),
  };

  const customer = {
    name: str(detail.customer?.name) || "—",
    taxId: ensureThaiTaxId(str(detail.customer?.taxId)),
    address: str(detail.customer?.address) || "—",
    phone: str(detail.customer?.phone),
    customerUserId:
      detail.customer?.customerUserId != null && Number.isFinite(detail.customer.customerUserId)
        ? detail.customer.customerUserId
        : undefined,
  };

  const docDateRaw = str(detail.document?.documentDate);
  const document = {
    documentTitleTh: str(detail.document?.documentTitleTh) || defaults.document.documentTitleTh,
    documentTitleEn: str(detail.document?.documentTitleEn) || defaults.document.documentTitleEn,
    documentDate: isDmy(docDateRaw) ? docDateRaw : defaults.document.documentDate,
    taxInvoiceNumber: str(detail.document?.taxInvoiceNumber) || "—",
    documentLabel: str(detail.document?.documentLabel),
    linkedBookingReference: str(detail.document?.linkedBookingReference),
    linkedBookingId: str(detail.document?.linkedBookingId),
  };

  const rawItems = detail.items;
  const items =
    rawItems && rawItems.length > 0
      ? rawItems.map((it, idx) => ({
          no: Math.max(1, Math.floor(num(it.no, idx + 1))),
          description: str(it.description) || "—",
          descriptionDetails: str(it.descriptionDetails),
          note: str(it.note),
          referenceInvoice: str(it.referenceInvoice),
          quantity: Math.max(0.01, num(it.quantity, 1)),
          unit: str(it.unit) || "Unit",
          unitPrice: num(it.unitPrice, 0),
          amount: num(it.amount, 0),
        }))
      : defaults.items;

  const remarks = {
    withholdingTaxNoteTh:
      str(detail.remarks?.withholdingTaxNoteTh) ||
      defaults.remarks.withholdingTaxNoteTh,
    withholdingTaxNoteEn:
      str(detail.remarks?.withholdingTaxNoteEn) ||
      defaults.remarks.withholdingTaxNoteEn,
    paymentInstructionTh:
      str(detail.remarks?.paymentInstructionTh) ||
      defaults.remarks.paymentInstructionTh,
    bankAccountDetails:
      str(detail.remarks?.bankAccountDetails) ||
      defaults.remarks.bankAccountDetails,
  };

  const customerDate = str(detail.signatures?.customerDate);
  const receivedByDate = str(detail.signatures?.receivedByDate);
  const accountantDate = str(detail.signatures?.accountantDate);
  const approvedByDate = str(detail.signatures?.approvedByDate);
  const signatureFallback = document.documentDate;

  return applyLockedDocumentTitles(
    {
      entityType: resolvedEntityType,
      entityId: resolvedEntityId > 0 ? resolvedEntityId : defaults.entityId,
      seller,
      customer,
      document,
      items,
      discount: num(detail.discount, 0),
      vatPercent: num(detail.vatPercent, 0),
      subtotal: num(detail.subtotal, 0),
      beforeVat: num(detail.beforeVat, 0),
      vatAmount: num(detail.vatAmount, 0),
      grandTotal: num(detail.grandTotal, 0),
      remarks,
      signatures: {
        customerDate: isDmy(customerDate) ? customerDate : signatureFallback,
        receivedByDate:
          docKind === "receipt"
            ? isDmy(receivedByDate)
              ? receivedByDate
              : signatureFallback
            : "",
        accountantDate: isDmy(accountantDate)
          ? accountantDate
          : signatureFallback,
        approvedByDate: isDmy(approvedByDate)
          ? approvedByDate
          : signatureFallback,
      },
      templateRevision:
        str(detail.templateRevision) || defaults.templateRevision,
    },
    docKind,
  );
}

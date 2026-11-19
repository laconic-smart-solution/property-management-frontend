import type { TaxInvoiceDetail } from "@/shared/api/lily-tax-invoice-api";
import { getTaxInvoiceFormDefaults } from "@/pages/billing/tax-invoice-form.defaults";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import { isTaxInvoiceEntityType, type TaxInvoiceEntityType } from "@/pages/billing/tax-invoice-entity";
import {
  applyInvoiceSignatureDefaults,
  documentTitleThMatchingEnglish,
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

export function resolveVatEnabledFormChoice(
  vatEnabled: boolean | null | undefined,
  vatPercent: unknown,
): "yes" | "no" {
  if (vatEnabled != null) {
    return vatEnabled ? "yes" : "no";
  }
  return num(vatPercent, 0) > 0 ? "yes" : "no";
}

export function resolveDiscountEnabledFormChoice(
  discountEnabled: boolean | null | undefined,
  discount: unknown,
): "yes" | "no" {
  if (discountEnabled != null) {
    return discountEnabled ? "yes" : "no";
  }
  return num(discount, 0) > 0 ? "yes" : "no";
}

/** Returns 13-digit tax id digits only when valid; otherwise empty (no display placeholder). */
function normalizeThaiTaxIdForForm(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.length !== 13) return "";
  if (/^0{13}$/.test(d)) return "";
  return d;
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

function toDmyOrEmpty(raw: string | null | undefined): string {
  if (!raw) return "";
  const t = raw.trim();
  if (isDmy(t)) return t;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (m) {
    return `${m[3]}/${m[2]}/${m[1]}`;
  }
  return "";
}

/**
 * Maps Lily `TaxInvoiceDetailDto` to {@link TaxInvoiceFormValues} for {@link InvoicePreview} (read-only).
 */
export function mapTaxInvoiceDetailToFormValues(detail: TaxInvoiceDetail): TaxInvoiceFormValues {
  const resolvedEntityType: TaxInvoiceEntityType | undefined =
    detail.entityType != null && isTaxInvoiceEntityType(detail.entityType)
      ? detail.entityType
      : detail.bookingId != null && detail.bookingId > 0
        ? "CUSTOMER_BOOKING"
        : undefined;
  const resolvedEntityId =
    detail.entityId != null && detail.entityId > 0
      ? detail.entityId
      : detail.bookingId != null && detail.bookingId > 0
        ? detail.bookingId
        : undefined;

  const docKind: TaxInvoiceDocumentKind = isReceiptDocumentTitle(
    str(detail.document?.documentTitleEn),
  )
    ? "receipt"
    : "invoice";

  const defaults = getTaxInvoiceFormDefaults({
    entityType: resolvedEntityType,
    entityId:
      resolvedEntityId != null && resolvedEntityId > 0
        ? resolvedEntityId
        : undefined,
    documentKind: docKind,
  });

  const seller = {
    logoUrl: str(detail.seller?.logoUrl),
    companyName: str(detail.seller?.companyName) || "—",
    address: str(detail.seller?.address) || "—",
    phone: str(detail.seller?.phone),
    email: validEmailOrEmpty(str(detail.seller?.email)),
    taxId: normalizeThaiTaxIdForForm(str(detail.seller?.taxId)),
    stampImageUrl: str(detail.seller?.stampImageUrl),
    signatureImageUrl: str(detail.seller?.signatureImageUrl),
    signatoryTitle:
      str((detail.seller as Record<string, unknown> | undefined)?.signatoryTitle),
    signatoryName:
      str(detail.seller?.signatoryName) &&
      str(detail.seller?.signatoryName) !== "—" &&
      str(detail.seller?.signatoryName) !== "-"
        ? str(detail.seller?.signatoryName)
        : "ในนามของบริษัท ซีนิคฮับ จำกัด",
    signatoryNameEn:
      str(detail.seller?.signatoryNameEn) &&
      str(detail.seller?.signatoryNameEn) !== "—" &&
      str(detail.seller?.signatoryNameEn) !== "-"
        ? str(detail.seller?.signatoryNameEn)
        : "In the name of Zenichub Co., Ltd",
  };

  const customer = {
    name: str(detail.customer?.name) || "—",
    taxId: normalizeThaiTaxIdForForm(str(detail.customer?.taxId)),
    address: str(detail.customer?.address) || "—",
    phone: str(detail.customer?.phone),
    customerUserId:
      detail.customer?.customerUserId != null && Number.isFinite(detail.customer.customerUserId)
        ? detail.customer.customerUserId
        : 0,
  };

  const docDateRaw = str(detail.document?.documentDate);
  const dueDateRaw = str(detail.document?.dueDate);
  const document = {
    documentTitleEn: str(detail.document?.documentTitleEn) || defaults.document.documentTitleEn,
    documentTitleTh:
      documentTitleThMatchingEnglish(
        str(detail.document?.documentTitleEn) || defaults.document.documentTitleEn,
        str(detail.document?.documentTitleTh),
      ) || defaults.document.documentTitleTh,
    documentDate: isDmy(docDateRaw) ? docDateRaw : defaults.document.documentDate,
    dueDate: isDmy(dueDateRaw) ? dueDateRaw : "",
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

  const signatureDates = document.documentDate;

  const mt = detail.maintenanceTotalThb;
  const ap = detail.adminPayThb;
  const maintenanceBreakdown =
    mt != null &&
    ap != null &&
    Number.isFinite(Number(mt)) &&
    Number.isFinite(Number(ap))
      ? {
          totalMaintenanceThb: num(mt, 0),
          adminPayThb: num(ap, 0),
        }
      : undefined;

  return applyInvoiceSignatureDefaults(
    {
      ...(resolvedEntityType != null ? { entityType: resolvedEntityType } : {}),
      ...(resolvedEntityId != null && resolvedEntityId > 0
        ? { entityId: resolvedEntityId }
        : {}),
      seller,
      customer,
      document,
      items,
      discount: num(detail.discount, 0),
      discountKind: "fixed",
      discountPercentage: 0,
      discountEnabled: resolveDiscountEnabledFormChoice(
        detail.discountEnabled,
        detail.discount,
      ),
      vatEnabled: resolveVatEnabledFormChoice(detail.vatEnabled, detail.vatPercent),
      vatPercent: num(detail.vatPercent, 0),
      subtotal: num(detail.subtotal, 0),
      beforeVat: num(detail.beforeVat, 0),
      vatAmount: num(detail.vatAmount, 0),
      grandTotal: num(detail.grandTotal, 0),
      ...(maintenanceBreakdown != null ? { maintenanceBreakdown } : {}),
      remarks,
      signatures: {
        customerDate: toDmyOrEmpty(detail.signatures?.customerDate),
        receivedByDate:
          docKind === "receipt"
            ? toDmyOrEmpty(detail.signatures?.receivedByDate) || signatureDates
            : "",
        accountantDate:
          toDmyOrEmpty(detail.signatures?.accountantDate) || signatureDates,
        accountantSignatureImageUrl: str(
          detail.signatures?.accountantSignatureImageUrl,
        ),
        approvedByDate:
          toDmyOrEmpty(detail.signatures?.approvedByDate) || signatureDates,
        approvedBySignatureImageUrl: str(
          detail.signatures?.approvedBySignatureImageUrl,
        ),
      },
      templateRevision:
        str(detail.templateRevision) || defaults.templateRevision,
    },
    docKind,
  );
}

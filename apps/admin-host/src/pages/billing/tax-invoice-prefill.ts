import { isAxiosError } from "axios";
import { lilyBillingClient } from "@/shared/api/lily-billing-client";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import { normalizeLilyImageFileUrl } from "@/shared/api/lily-image-client";
import type { InvoiceFormValues } from "./invoice-form.schema";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";
import type { TaxInvoiceEntityType } from "./tax-invoice-entity";
import { suggestTaxInvoiceNumber } from "./tax-invoice-number";
import { lineAmount } from "./tax-invoice-form.totals";

export type TaxInvoicePrefillApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

export type TaxInvoicePrefillSellerPayload = {
  logoUrl?: string;
  companyName?: string;
  address?: string;
  phone?: string;
  email?: string;
  taxId?: string;
  stampImageUrl?: string;
  signatureImageUrl?: string;
  signatoryTitle?: string;
  signatoryName?: string;
  signatoryNameEn?: string;
};

export type TaxInvoicePrefillLinePayload = {
  no?: number;
  description?: string;
  descriptionDetails?: string;
  note?: string;
  referenceInvoice?: string;
  quantity?: number | string;
  unit?: string;
  unitPrice?: number | string;
  amount?: number | string;
};

export type TaxInvoicePrefillRemarksPayload = {
  withholdingTaxNoteTh?: string;
  withholdingTaxNoteEn?: string;
  paymentInstructionTh?: string;
  bankAccountDetails?: string;
};

export type TaxInvoicePrefillPayload = {
  seller?: TaxInvoicePrefillSellerPayload;
  customer: {
    name?: string;
    taxId?: string;
    address?: string;
    phone?: string;
    customerUserId?: number;
  };
  document: {
    documentTitleTh?: string;
    documentTitleEn?: string;
    linkedBookingReference?: string;
    linkedBookingId?: string;
    documentDate?: string;
    dueDate?: string;
    taxInvoiceNumber?: string;
    documentLabel?: string;
  };
  firstLine: {
    description?: string;
    unitPrice?: number | string;
  };
  /** Latest Lily tax invoice row for this booking — send as `draftId` on save. */
  existingTaxInvoiceDraftId?: number;
  items?: TaxInvoicePrefillLinePayload[];
  discount?: number | string;
  discountKind?: "fixed" | "percent";
  discountPercentage?: number | string;
  discountEnabled?: boolean | null;
  vatEnabled?: boolean | null;
  vatPercent?: number | string;
  subtotal?: number | string;
  beforeVat?: number | string;
  vatAmount?: number | string;
  grandTotal?: number | string;
  remarks?: TaxInvoicePrefillRemarksPayload;
  templateRevision?: string;
  bookingCurrencyCode?: string;
};

function mergeNonEmpty(api: string | undefined | null, base: string | undefined): string {
  const b = base ?? "";
  if (api == null) {
    return b;
  }
  const t = String(api).trim();
  return t !== "" && t !== "—" && t !== "-" ? t : b;
}

/** Keep the form's current seller/org value; fill from API only when empty. */
function mergeKeepExisting(api: string | undefined | null, base: string | undefined): string {
  const b = (base ?? "").trim();
  if (b && b !== "—" && b !== "-") {
    return base ?? "";
  }
  return mergeNonEmpty(api, base);
}

function mergeImageUrl(api: string | undefined | null, base: string | undefined): string {
  const merged = mergeNonEmpty(api, base).trim();
  if (!merged) {
    return "";
  }
  return normalizeLilyImageFileUrl(merged);
}

function mapPrefillLine(row: TaxInvoicePrefillLinePayload, i: number): TaxInvoiceFormValues["items"][number] {
  const qty = Number(row.quantity ?? 1) || 1;
  const unitPrice = Number(row.unitPrice ?? 0);
  return {
    no: row.no ?? i + 1,
    description: row.description ?? "",
    descriptionDetails: row.descriptionDetails ?? "",
    note: row.note ?? "",
    referenceInvoice: row.referenceInvoice ?? "",
    quantity: qty,
    unit: row.unit?.trim() || "Pack",
    unitPrice,
    amount: Number.isFinite(Number(row.amount)) ? Number(row.amount) : lineAmount(qty, unitPrice),
  };
}

export async function fetchTaxInvoicePrefill(params: {
  bookingId: number;
  bookingReference?: string;
}): Promise<TaxInvoicePrefillPayload> {
  try {
    const { data: body } =
      await lilyBillingClient.get<TaxInvoicePrefillApiEnvelope<TaxInvoicePrefillPayload>>(
        "/tax-invoices/prefill",
        {
          params: {
            bookingId: params.bookingId,
            ...(params.bookingReference?.trim()
              ? { bookingReference: params.bookingReference.trim() }
              : {}),
          },
        },
      );
    if (!body.success || !body.data) {
      throw new Error(body.message || "Prefill response invalid");
    }
    return body.data;
  } catch (e) {
    if (isAxiosError(e)) {
      throw new Error(
        axiosErrorMessage(e, `Prefill failed (${e.response?.status ?? "error"})`),
      );
    }
    throw e;
  }
}

export async function fetchTaxInvoicePrefillFromContract(params: {
  contractId: number;
  entityType?: "SERVICE_CONTRACT" | "RENTAL_CONTRACT";
}): Promise<TaxInvoicePrefillPayload> {
  try {
    const { data: body } =
      await lilyBillingClient.get<TaxInvoicePrefillApiEnvelope<TaxInvoicePrefillPayload>>(
        "/tax-invoices/prefill/contract",
        {
          params: {
            contractId: params.contractId,
            ...(params.entityType ? { entityType: params.entityType } : {}),
          },
        },
      );
    if (!body.success || !body.data) {
      throw new Error(body.message || "Prefill response invalid");
    }
    return { ...body.data, customer: {} };
  } catch (e) {
    if (isAxiosError(e)) {
      throw new Error(
        axiosErrorMessage(e, `Prefill failed (${e.response?.status ?? "error"})`),
      );
    }
    throw e;
  }
}

export type CustomerContractOption = {
  entityType: "RENTAL_CONTRACT" | "SERVICE_CONTRACT" | string;
  entityId: number;
  contractNumber: string;
  title: string;
  startDate?: string;
  endDate?: string;
  amount?: number;
  billingCycle?: string;
  label: string;
};

export async function fetchCustomerContracts(
  customerUserId: number,
): Promise<CustomerContractOption[]> {
  try {
    const { data: body } =
      await lilyBillingClient.get<TaxInvoicePrefillApiEnvelope<CustomerContractOption[]>>(
        "/tax-invoices/customer-contracts",
        {
          params: { customerUserId },
        },
      );
    if (!body.success || !body.data) {
      throw new Error(body.message || "Failed to load customer contracts");
    }
    return body.data;
  } catch (e) {
    if (isAxiosError(e)) {
      throw new Error(
        axiosErrorMessage(e, `Load contracts failed (${e.response?.status ?? "error"})`),
      );
    }
    throw e;
  }
}

export function mergeTaxInvoicePrefill<
  T extends TaxInvoiceFormValues | InvoiceFormValues,
>(base: T, p: TaxInvoicePrefillPayload): T {
  const c = p.customer ?? {};
  const d = p.document ?? {};
  const fl = p.firstLine ?? {};
  const s = p.seller ?? {};
  const r = p.remarks ?? {};

  const unitPriceFromFirstLine = Number(fl.unitPrice ?? 0);

  let items: TaxInvoiceFormValues["items"];
  if (p.items && p.items.length > 0) {
    items = p.items.map((row, i) => {
      const mapped = mapPrefillLine(row, i);
      const q = Number(mapped.quantity) || 1;
      const up = Number(mapped.unitPrice) || 0;
      return { ...mapped, amount: lineAmount(q, up) };
    });
  } else {
    items = base.items.map((row, i) => {
      if (i !== 0) {
        return row;
      }
      const description = (fl.description?.trim() || row.description).trim() || row.description;
      const ref =
        d.linkedBookingReference?.trim() ||
        base.document.linkedBookingReference?.trim() ||
        "";
      const referenceInvoice = row.referenceInvoice ?? "";
      const unitPrice = Number.isFinite(unitPriceFromFirstLine) ? unitPriceFromFirstLine : Number(row.unitPrice) || 0;
      const qty = Number(row.quantity) || 1;
      const amount = lineAmount(qty, unitPrice);
      return {
        ...row,
        description,
        unitPrice,
        amount,
        referenceInvoice,
      };
    });
  }

  const num = (v: number | string | undefined, fallback: number) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  };

  const mergedDocumentDate = d.documentDate?.trim()
    ? d.documentDate.trim()
    : base.document.documentDate;
  const mergedLinkedBookingId =
    d.linkedBookingId != null && d.linkedBookingId !== ""
      ? d.linkedBookingId.trim()
      : (base.document.linkedBookingId ?? "").trim();
  let taxInvoiceNumber = mergeNonEmpty(d.taxInvoiceNumber, base.document.taxInvoiceNumber);
  if (!taxInvoiceNumber.trim()) {
    taxInvoiceNumber = suggestTaxInvoiceNumber({
      documentDateDmy: mergedDocumentDate,
      linkedBookingId: mergedLinkedBookingId || undefined,
    });
  }

  return {
    ...base,
    entityType: base.entityType,
    entityId: base.entityId,
    seller: {
      logoUrl: mergeKeepExisting(s.logoUrl, base.seller.logoUrl),
      logoFile: base.seller.logoFile ?? null,
      companyName: mergeKeepExisting(s.companyName, base.seller.companyName),
      address: mergeKeepExisting(s.address, base.seller.address),
      phone: mergeKeepExisting(s.phone, base.seller.phone),
      email: mergeKeepExisting(s.email, base.seller.email),
      taxId: mergeKeepExisting(s.taxId, base.seller.taxId),
      stampImageUrl: mergeKeepExisting(s.stampImageUrl, base.seller.stampImageUrl),
      stampFile: base.seller.stampFile ?? null,
      signatureImageUrl: mergeKeepExisting(
        s.signatureImageUrl,
        base.seller.signatureImageUrl,
      ),
      signatureFile: base.seller.signatureFile ?? null,
      signatoryTitle: mergeKeepExisting(s.signatoryTitle, base.seller.signatoryTitle),
      signatoryName: mergeKeepExisting(s.signatoryName, base.seller.signatoryName),
      signatoryNameEn: mergeKeepExisting(s.signatoryNameEn, base.seller.signatoryNameEn),
    },
    customer: {
      ...base.customer,
      name: mergeKeepExisting(c.name, base.customer.name),
      taxId: mergeKeepExisting(c.taxId, base.customer.taxId),
      address: mergeKeepExisting(c.address, base.customer.address),
      phone: mergeKeepExisting(c.phone, base.customer.phone),
      ...(c.customerUserId != null ? { customerUserId: c.customerUserId } : {}),
    },
    document: {
      ...base.document,
      documentTitleTh: mergeNonEmpty(d.documentTitleTh, base.document.documentTitleTh),
      documentTitleEn: mergeNonEmpty(d.documentTitleEn, base.document.documentTitleEn),
      ...(d.linkedBookingReference != null && d.linkedBookingReference !== ""
        ? { linkedBookingReference: d.linkedBookingReference }
        : {}),
      ...(d.linkedBookingId != null && d.linkedBookingId !== "" ? { linkedBookingId: d.linkedBookingId } : {}),
      documentDate: mergedDocumentDate,
      ...(d.dueDate?.trim() ? { dueDate: d.dueDate.trim() } : {}),
      taxInvoiceNumber,
      documentLabel: mergeNonEmpty(d.documentLabel, base.document.documentLabel ?? ""),
    },
    items,
    discount: p.discount != null ? num(p.discount, base.discount) : base.discount,
    discountKind:
      p.discountKind === "percent"
        ? "percent"
        : p.discountKind === "fixed"
          ? "fixed"
          : base.discountKind,
    discountPercentage:
      p.discountPercentage != null
        ? num(p.discountPercentage, base.discountPercentage)
        : base.discountPercentage,
    discountEnabled:
      p.discountEnabled != null
        ? p.discountEnabled
          ? "yes"
          : "no"
        : p.discount != null && num(p.discount, 0) > 0
          ? "yes"
          : base.discountEnabled,
    vatEnabled:
      p.vatEnabled != null
        ? p.vatEnabled
          ? "yes"
          : "no"
        : base.vatEnabled,
    vatPercent: p.vatPercent != null ? num(p.vatPercent, base.vatPercent) : base.vatPercent,
    subtotal: p.subtotal != null ? num(p.subtotal, base.subtotal) : base.subtotal,
    beforeVat: p.beforeVat != null ? num(p.beforeVat, base.beforeVat) : base.beforeVat,
    vatAmount: p.vatAmount != null ? num(p.vatAmount, base.vatAmount) : base.vatAmount,
    grandTotal: p.grandTotal != null ? num(p.grandTotal, base.grandTotal) : base.grandTotal,
    remarks: {
      withholdingTaxNoteTh: mergeNonEmpty(r.withholdingTaxNoteTh, base.remarks.withholdingTaxNoteTh),
      withholdingTaxNoteEn: mergeNonEmpty(r.withholdingTaxNoteEn, base.remarks.withholdingTaxNoteEn),
      paymentInstructionTh: mergeNonEmpty(r.paymentInstructionTh, base.remarks.paymentInstructionTh),
      bankAccountDetails: mergeNonEmpty(r.bankAccountDetails, base.remarks.bankAccountDetails),
    },
    templateRevision: mergeNonEmpty(p.templateRevision, base.templateRevision ?? ""),
  };
}

/** Default buyer address when booking prefill has no customer address. */
export const BOOKING_CUSTOMER_ADDRESS_FALLBACK = "Bangkok, Thailand";

export function applyBookingCustomerAddressFallback<
  T extends TaxInvoiceFormValues | InvoiceFormValues,
>(
  values: T,
  entityType: TaxInvoiceEntityType | null | undefined,
): T {
  if (entityType !== "CUSTOMER_BOOKING") {
    return values;
  }
  if (values.customer.address?.trim()) {
    return values;
  }
  return {
    ...values,
    customer: {
      ...values.customer,
      address: BOOKING_CUSTOMER_ADDRESS_FALLBACK,
    },
  };
}

import { isAxiosError } from "axios";
import { lilyBillingClient } from "@/shared/api/lily-billing-client";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import type { InvoiceFormValues } from "./invoice-form.schema";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";
import {
  computeItemsSubtotal,
  computeTaxInvoiceDiscountAppliedThb,
} from "./tax-invoice-form.totals";
import { isReceiptDocumentTitle } from "./tax-invoice-document-kind";

export type TaxInvoiceDraftApiEnvelope<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T;
};

export type TaxInvoiceDraftSaveResponse = {
  id: number;
};

export type TaxInvoiceIssueOptions = {
  /** Issue without company stamp / e-sign; server verifies the force-issue permission. */
  forceIssue?: boolean;
};

export function buildTaxInvoiceDraftPayload(
  values: TaxInvoiceFormValues | InvoiceFormValues,
  draftId: number | null,
  options?: TaxInvoiceIssueOptions,
): Record<string, unknown> {
  const seller = {
    ...values.seller,
    // File uploads are handled on selection in the UI, before save/submit.
    logoFile: undefined,
    stampFile: undefined,
    signatureFile: undefined,
  };
  const subtotal = computeItemsSubtotal(values.items);
  const discountEnabledChoice =
    values.discountEnabled === "yes" ? "yes" : "no";
  const discountAppliedThb = computeTaxInvoiceDiscountAppliedThb(subtotal, {
    discount: values.discount,
    discountKind: values.discountKind,
    discountPercentage: values.discountPercentage,
    discountEnabled: discountEnabledChoice,
  });
  const {
    discountKind: _omitDiscountKind,
    discountPercentage: _omitDiscountPct,
    discountEnabled: _omitDiscountEnabled,
    vatEnabled: vatEnabledChoice,
    items,
    ...rest
  } = values;
  let itemsToUse = items;
  if (isReceiptDocumentTitle(values.document?.documentTitleEn)) {
    const singleRef =
      items.slice().reverse().find((it) => it.referenceInvoice?.trim())?.referenceInvoice?.trim() || "";
    itemsToUse = items.map((it, idx, arr) => ({
      ...it,
      referenceInvoice: idx === arr.length - 1 ? singleRef : "",
    }));
  }
  return {
    ...rest,
    items: itemsToUse,
    seller,
    discount: discountAppliedThb,
    discountEnabled: discountEnabledChoice === "yes",
    vatEnabled: vatEnabledChoice === "yes",
    ...(options?.forceIssue ? { forceIssue: true } : {}),
    ...(draftId != null && draftId > 0 ? { draftId } : {}),
  };
}

function existingIdFromConflictBody(data: unknown): number | null {
  if (!data || typeof data !== "object") {
    return null;
  }
  const meta = (data as { meta?: { existingTaxInvoiceId?: unknown } }).meta;
  const raw = meta?.existingTaxInvoiceId;
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function throwConflictOrEnvelope(
  err: unknown,
  conflictFallback: string,
): never {
  if (isAxiosError(err) && err.response?.status === 409) {
    const id = existingIdFromConflictBody(err.response.data);
    if (id != null) {
      const msg =
        (err.response.data &&
        typeof err.response.data === "object" &&
        "message" in err.response.data &&
        typeof (err.response.data as { message?: string }).message === "string"
          ? (err.response.data as { message: string }).message
          : null) || conflictFallback;
      const ex = new Error(msg) as Error & { existingTaxInvoiceId: number };
      ex.existingTaxInvoiceId = id;
      throw ex;
    }
  }
  throw new Error(axiosErrorMessage(err, "Request failed"));
}

export async function saveTaxInvoiceDraft(
  values: TaxInvoiceFormValues | InvoiceFormValues,
  draftId: number | null,
): Promise<TaxInvoiceDraftSaveResponse> {
  try {
    const { data: envelope } =
      await lilyBillingClient.post<TaxInvoiceDraftApiEnvelope<TaxInvoiceDraftSaveResponse>>(
        "/tax-invoices/draft",
        buildTaxInvoiceDraftPayload(values, draftId),
      );
    if (!envelope.success || envelope.data?.id == null) {
      throw new Error(envelope.message || "Save draft response invalid");
    }
    return envelope.data;
  } catch (e) {
    throwConflictOrEnvelope(e, "A draft already exists for this entity.");
  }
}

/** Final submit: validates on Lily, sets status ISSUED. Same JSON shape as draft save (include `draftId` when updating). */
export async function submitTaxInvoice(
  values: TaxInvoiceFormValues | InvoiceFormValues,
  draftId: number | null,
  options?: TaxInvoiceIssueOptions,
): Promise<TaxInvoiceDraftSaveResponse> {
  try {
    const { data: envelope } =
      await lilyBillingClient.post<TaxInvoiceDraftApiEnvelope<TaxInvoiceDraftSaveResponse>>(
        "/tax-invoices/submit",
        buildTaxInvoiceDraftPayload(values, draftId, options),
      );
    if (!envelope.success || envelope.data?.id == null) {
      throw new Error(envelope.message || "Submit response invalid");
    }
    return envelope.data;
  } catch (e) {
    throwConflictOrEnvelope(e, "A tax invoice already exists for this entity.");
  }
}

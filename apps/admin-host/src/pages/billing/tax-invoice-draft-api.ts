import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";

export type TaxInvoiceDraftApiEnvelope<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T;
};

export type TaxInvoiceDraftSaveResponse = {
  id: number;
};

export function buildTaxInvoiceDraftPayload(
  values: TaxInvoiceFormValues,
  draftId: number | null,
): Record<string, unknown> {
  return {
    ...values,
    ...(draftId != null && draftId > 0 ? { draftId } : {}),
  };
}

function parseApiErrorMessage(text: string, fallback: string): string {
  try {
    const errBody = JSON.parse(text) as { message?: string };
    if (errBody.message && String(errBody.message).trim()) {
      return String(errBody.message).trim();
    }
  } catch {
    // ignore
  }
  return fallback;
}

export async function saveTaxInvoiceDraft(
  values: TaxInvoiceFormValues,
  draftId: number | null,
): Promise<TaxInvoiceDraftSaveResponse> {
  const body = buildTaxInvoiceDraftPayload(values, draftId);
  const token = getAccessToken();
  const res = await fetch(`${appEnv.lilyApiOrigin}/api/v1/billing/tax-invoices/draft`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) {
    if (res.status === 409 && text) {
      try {
        const errBody = JSON.parse(text) as TaxInvoiceDraftApiEnvelope<unknown> & { meta?: { existingTaxInvoiceId?: number } };
        const id = errBody.meta && typeof errBody.meta === "object" && "existingTaxInvoiceId" in errBody.meta
          ? Number((errBody.meta as { existingTaxInvoiceId: number }).existingTaxInvoiceId)
          : NaN;
        if (Number.isFinite(id) && id > 0) {
          const ex = new Error(errBody.message || "A draft already exists for this booking.") as Error & {
            existingTaxInvoiceId: number;
          };
          ex.existingTaxInvoiceId = id;
          throw ex;
        }
      } catch (e) {
        if (e instanceof Error && "existingTaxInvoiceId" in e) {
          throw e;
        }
      }
    }
    throw new Error(parseApiErrorMessage(text, text || `Save draft failed (${res.status})`));
  }
  let parsed: TaxInvoiceDraftApiEnvelope<TaxInvoiceDraftSaveResponse>;
  try {
    parsed = JSON.parse(text) as TaxInvoiceDraftApiEnvelope<TaxInvoiceDraftSaveResponse>;
  } catch {
    throw new Error("Invalid response from server");
  }
  if (!parsed.success || parsed.data?.id == null) {
    throw new Error(parsed.message || "Save draft response invalid");
  }
  return parsed.data;
}

/** Final submit: validates on Lily, sets status ISSUED. Same JSON shape as draft save (include `draftId` when updating). */
export async function submitTaxInvoice(
  values: TaxInvoiceFormValues,
  draftId: number | null,
): Promise<TaxInvoiceDraftSaveResponse> {
  const body = buildTaxInvoiceDraftPayload(values, draftId);
  const token = getAccessToken();
  const res = await fetch(`${appEnv.lilyApiOrigin}/api/v1/billing/tax-invoices/submit`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const text = await res.text().catch(() => "");
  if (!res.ok) {
    if (res.status === 409 && text) {
      try {
        const errBody = JSON.parse(text) as TaxInvoiceDraftApiEnvelope<unknown> & { meta?: { existingTaxInvoiceId?: number } };
        const id = errBody.meta && typeof errBody.meta === "object" && "existingTaxInvoiceId" in errBody.meta
          ? Number((errBody.meta as { existingTaxInvoiceId: number }).existingTaxInvoiceId)
          : NaN;
        if (Number.isFinite(id) && id > 0) {
          const ex = new Error(errBody.message || "A tax invoice already exists for this booking.") as Error & {
            existingTaxInvoiceId: number;
          };
          ex.existingTaxInvoiceId = id;
          throw ex;
        }
      } catch (e) {
        if (e instanceof Error && "existingTaxInvoiceId" in e) {
          throw e;
        }
      }
    }
    throw new Error(parseApiErrorMessage(text, text || `Submit failed (${res.status})`));
  }
  let parsed: TaxInvoiceDraftApiEnvelope<TaxInvoiceDraftSaveResponse>;
  try {
    parsed = JSON.parse(text) as TaxInvoiceDraftApiEnvelope<TaxInvoiceDraftSaveResponse>;
  } catch {
    throw new Error("Invalid response from server");
  }
  if (!parsed.success || parsed.data?.id == null) {
    throw new Error(parsed.message || "Submit response invalid");
  }
  return parsed.data;
}

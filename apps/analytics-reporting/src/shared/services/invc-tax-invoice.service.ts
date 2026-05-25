import { lilyBillingClient } from "../api/lily-billing-client";
import type {
  LilyBillingApiEnvelope,
  TaxInvoiceSummaryDto,
  TaxInvoiceSummaryFilter,
} from "../types/invc-tax-invoice-api.types";

export const invcTaxInvoiceService = {
  summary: async (filter?: TaxInvoiceSummaryFilter): Promise<TaxInvoiceSummaryDto> => {
    const res = await lilyBillingClient.post<LilyBillingApiEnvelope<TaxInvoiceSummaryDto>>(
      "/tax-invoices/summary",
      { filter: filter ?? {} },
    );
    const payload = res.data;
    if (!payload.success || !payload.data) {
      throw new Error(payload.message ?? "Failed to load invoice summary");
    }
    return payload.data;
  },
};

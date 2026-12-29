import { isAxiosError } from "axios";
import { appEnv } from "@repo/config/public-env";
import type { TaxInvoiceEntityType } from "@/pages/billing/tax-invoice-entity";
import { lilyBillingClient } from "@/shared/api/lily-billing-client";

export type SummaryReceiptType = "ALL" | "RECEIPT" | "TAX_INVOICE";

export type SummaryReceiptParams = {
  /** First and last payment date, `yyyy-MM-dd`, both inclusive. */
  from: string;
  to: string;
  receiptType: SummaryReceiptType;
  source?: TaxInvoiceEntityType;
  paymentMethod?: string;
};

/** `GET /api/v1/reports/summary-receipt/pdf` */
export async function fetchSummaryReceiptPdf(
  params: SummaryReceiptParams,
): Promise<Blob> {
  try {
    const res = await lilyBillingClient.get<Blob>("/summary-receipt/pdf", {
      baseURL: `${appEnv.lilyApiOrigin}/api/v1/reports`,
      params,
      responseType: "blob",
      headers: { Accept: "application/pdf, application/json" },
    });
    return new Blob([res.data], { type: "application/pdf" });
  } catch (error) {
    throw new Error(await blobErrorMessage(error));
  }
}

/** With `responseType: "blob"` the JSON error envelope arrives as a Blob too. */
async function blobErrorMessage(error: unknown): Promise<string> {
  if (isAxiosError(error)) {
    if (error.response?.status === 403) {
      return "You do not have permission to run this report.";
    }
    if (error.response?.data instanceof Blob) {
      try {
        const body = JSON.parse(await error.response.data.text()) as {
          message?: string;
        };
        if (body.message) return body.message;
      } catch {
        // Not a JSON envelope.
      }
    }
  }
  return "The report could not be generated. Please try again.";
}

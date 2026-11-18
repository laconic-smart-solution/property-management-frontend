/** Printed form number at the bottom-right of invoices (Zenichub template). */
export const DEFAULT_INVOICE_TEMPLATE_REVISION = "22-12-17";

export function resolveInvoiceTemplateRevision(
  value: string | null | undefined,
): string {
  const t = value?.trim();
  if (!t || t === "booking-contract-auto") {
    return DEFAULT_INVOICE_TEMPLATE_REVISION;
  }
  return t;
}

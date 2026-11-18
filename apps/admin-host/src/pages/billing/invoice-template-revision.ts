/** Printed form number at the bottom-right of invoices (Zenichub template). */
export const DEFAULT_INVOICE_TEMPLATE_REVISION = "22-12-17";

/** Import / auto-issue tags are not the printed form number (e.g. booking-contract-auto, legacy-excel-2026-10-26). */
const PRINTED_FORM_NUMBER = /^\d{2}-\d{2}-\d{2}$/;

export function resolveInvoiceTemplateRevision(
  value: string | null | undefined,
): string {
  const t = value?.trim();
  if (!t || !PRINTED_FORM_NUMBER.test(t)) {
    return DEFAULT_INVOICE_TEMPLATE_REVISION;
  }
  return t;
}

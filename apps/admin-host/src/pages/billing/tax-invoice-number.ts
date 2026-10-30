import { todayDmyString } from "@repo/ui";

/**
 * Suggest next invoice number: "IV" + YYYYMM + "-0001" (or sequential if booking id is given, formatted with 4 digits).
 */
export function suggestInvoiceNumber(params?: {
  documentDateDmy?: string | null;
  linkedBookingId?: string | null;
}): string {
  const ym =
    (params?.documentDateDmy ? yearMonthFromDmy(params.documentDateDmy) : null) ??
    yearMonthFromDmy(todayDmyString()) ??
    fallbackYearMonth();
  const rawId = String(params?.linkedBookingId ?? "").trim();
  const bookingNum = /^\d+$/.test(rawId) ? Number.parseInt(rawId, 10) : NaN;
  const seq = Number.isFinite(bookingNum) ? Math.abs(bookingNum % 10000) : 1;
  const nnnn = String(seq).padStart(4, "0");
  return `IV${ym}-${nnnn}`;
}

/**
 * Legacy alias for suggestInvoiceNumber to maintain compatibility.
 */
export const suggestTaxInvoiceNumber = suggestInvoiceNumber;

/**
 * Suggest next receipt / tax invoice number: YYYYMM + "-001" (3 digits).
 */
export function suggestReceiptNumber(params?: {
  documentDateDmy?: string | null;
  linkedBookingId?: string | null;
}): string {
  const ym =
    (params?.documentDateDmy ? yearMonthFromDmy(params.documentDateDmy) : null) ??
    yearMonthFromDmy(todayDmyString()) ??
    fallbackYearMonth();
  const rawId = String(params?.linkedBookingId ?? "").trim();
  const bookingNum = /^\d+$/.test(rawId) ? Number.parseInt(rawId, 10) : NaN;
  const seq = Number.isFinite(bookingNum) ? Math.abs(bookingNum % 1000) : 1;
  const nnn = String(seq).padStart(3, "0");
  return `${ym}-${nnn}`;
}

function yearMonthFromDmy(dmy: string): string | null {
  const t = dmy?.trim();
  if (!t) {
    return null;
  }
  const p = t.split("/");
  if (p.length !== 3) {
    return null;
  }
  const day = Number(p[0]);
  const month = Number(p[1]);
  const year = Number(p[2]);
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return null;
  }
  if (month < 1 || month > 12) {
    return null;
  }
  return `${year}${String(month).padStart(2, "0")}`;
}

function fallbackYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}`;
}

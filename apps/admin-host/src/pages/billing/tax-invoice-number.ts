import { todayDmyString } from "@repo/ui";

/**
 * Provisional tax invoice number for drafts: {@code YYYYMM-NNN} (UI hint matches Lily prefill).
 * {@code NNN} is {@code bookingId mod 1000} when a numeric booking id is present, otherwise {@code 001}.
 */
export function suggestTaxInvoiceNumber(params: {
  documentDateDmy: string;
  linkedBookingId?: string | null;
}): string {
  const ym =
    yearMonthFromDmy(params.documentDateDmy) ??
    yearMonthFromDmy(todayDmyString()) ??
    fallbackYearMonth();
  const rawId = String(params.linkedBookingId ?? "").trim();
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

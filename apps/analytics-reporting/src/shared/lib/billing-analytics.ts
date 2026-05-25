import { toLocalInputDate } from "./analytics-date-range";
import type { TaxInvoiceSummaryDto } from "../types/invc-tax-invoice-api.types";

export function taxInvoiceSummaryFilter(
  startDate: string,
  endDate: string,
): { documentDateFrom: string; documentDateTo: string } {
  return { documentDateFrom: startDate, documentDateTo: endDate };
}

/** Previous period of equal length, ending the day before `startDate`. */
export function getPreviousAnalyticsPeriod(startDate: string, endDate: string) {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  const dayMs = 86_400_000;
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / dayMs) + 1);
  const prevEnd = new Date(start.getTime() - dayMs);
  const prevStart = new Date(prevEnd.getTime() - (days - 1) * dayMs);
  return {
    startDate: toLocalInputDate(prevStart),
    endDate: toLocalInputDate(prevEnd),
  };
}

export function percentChange(current: number, previous: number): number | undefined {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return undefined;
  if (previous === 0) {
    return current === 0 ? 0 : 100;
  }
  return ((current - previous) / previous) * 100;
}

export function summaryRevenueThb(summary: TaxInvoiceSummaryDto | null | undefined): number {
  if (!summary?.revenue) return 0;
  const n = Number(summary.revenue);
  return Number.isFinite(n) ? n : 0;
}

/** Booking revenue + tax invoice revenue (issued + paid in period). */
export function combinedRevenueThb(
  bookingRevenue: number,
  billingSummary: TaxInvoiceSummaryDto | null | undefined,
): number {
  return bookingRevenue + summaryRevenueThb(billingSummary);
}

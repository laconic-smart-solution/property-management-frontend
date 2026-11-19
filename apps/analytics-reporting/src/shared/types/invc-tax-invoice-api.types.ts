export type LilyBillingApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T | null;
};

export type TaxInvoiceSummaryFilter = {
  documentDateFrom?: string;
  documentDateTo?: string;
};

export type TaxInvoiceSummaryDto = {
  totalInvoices: number;
  totalAmount?: number | string | null;
  pending: number;
  issued?: number;
  issuedAmount?: number | string | null;
  paid: number;
  paidAmount?: number | string | null;
  dueSoon: number;
  dueSoonAmount?: number | string | null;
  overdue: number;
  overdueAmount?: number | string | null;
  recurringCount: number;
  revenue: number | string | null;
  collectionEfficiencyPercent?: number | null;
  expectedInflow7Days?: number | string | null;
  overdueHighRiskAmount?: number | string | null;
  overdueHighRiskCount?: number | null;
};

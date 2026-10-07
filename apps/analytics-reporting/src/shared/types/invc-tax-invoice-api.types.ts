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
  pending: number;
  paid: number;
  dueSoon: number;
  overdue: number;
  recurringCount: number;
  revenue: number | string | null;
  collectionEfficiencyPercent?: number | null;
  expectedInflow7Days?: number | string | null;
  overdueHighRiskAmount?: number | string | null;
  overdueHighRiskCount?: number | null;
};

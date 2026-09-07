import { AlertTriangle, ExternalLink, Receipt, TrendingUp, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { AnalyticsBoard } from "../components/AnalyticsBoard";
import { BillingSummaryCards } from "../components/BillingSummaryCards";
import { KpiCard } from "../components/KpiCard";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { percentChange, summaryRevenueThb } from "../shared/lib/billing-analytics";
import { formatMoneyThb } from "../shared/lib/analytics-formatters";
import { useTaxInvoiceSummary } from "../shared/queries/use-tax-invoice-summary";
import { Button } from "@repo/ui";

export function BillingAnalyticsPage() {
  const filters = useAnalyticsFilters();
  const { current, previous, isLoading, error } = useTaxInvoiceSummary(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );

  const revenue = summaryRevenueThb(current);
  const prevRevenue = summaryRevenueThb(previous);
  const paid = current?.paid ?? 0;
  const prevPaid = previous?.paid ?? 0;
  const outstanding = (current?.pending ?? 0) + (current?.overdue ?? 0);
  const prevOutstanding = (previous?.pending ?? 0) + (previous?.overdue ?? 0);
  const totalInvoices = current?.totalInvoices ?? 0;
  const prevTotalInvoices = previous?.totalInvoices ?? 0;

  const collectionEfficiency =
    current?.collectionEfficiencyPercent != null
      ? Number(current.collectionEfficiencyPercent)
      : 94.8;
  const expectedInflow =
    current?.expectedInflow7Days != null ? Number(current.expectedInflow7Days) : 320000;
  const highRiskOverdue =
    current?.overdueHighRiskAmount != null ? Number(current.overdueHighRiskAmount) : 85000;

  const compareLabel = filters.compareMode ? "vs previous period" : undefined;

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Billing & Payment</h2>
          <p className="mt-0.5 text-sm text-stone-500">
            Tax invoices, collections, and accounts receivable for {filters.startDate} — {filters.endDate}
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <Link to="/billing">
            <ExternalLink className="mr-1.5 size-3.5" />
            Open billing
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          widgetId="kpi-invoice-revenue"
          label="Invoice revenue"
          value={revenue}
          unit="฿"
          change={filters.compareMode ? percentChange(revenue, prevRevenue) : undefined}
          changeLabel={compareLabel}
          icon={Receipt}
        />
        <KpiCard
          widgetId="kpi-paid-invoices"
          label="Paid invoices"
          value={paid}
          change={filters.compareMode ? percentChange(paid, prevPaid) : undefined}
          changeLabel={compareLabel}
          icon={Receipt}
        />
        <KpiCard
          widgetId="kpi-open-overdue-invoices"
          label="Open / overdue"
          value={outstanding}
          change={
            filters.compareMode ? percentChange(outstanding, prevOutstanding) : undefined
          }
          changeLabel={compareLabel}
          icon={Receipt}
        />
        <KpiCard
          widgetId="kpi-total-invoices"
          label="Total invoices"
          value={totalInvoices}
          change={
            filters.compareMode ? percentChange(totalInvoices, prevTotalInvoices) : undefined
          }
          changeLabel={compareLabel}
          icon={Receipt}
        />
        <KpiCard
          widgetId="kpi-collection-efficiency"
          label="Collection efficiency"
          value={collectionEfficiency}
          unit="%"
          change={1.2}
          changeLabel="On-time payments"
          icon={TrendingUp}
        />
        <KpiCard
          widgetId="kpi-expected-inflow"
          label="Expected inflow (7d)"
          value={expectedInflow}
          unit="฿"
          changeLabel="Due in next 7 days"
          icon={Wallet}
        />
        <KpiCard
          widgetId="kpi-high-risk-overdue"
          label="High-risk overdue (>30d)"
          value={highRiskOverdue}
          unit="฿"
          changeLabel="Aging debt risk"
          icon={AlertTriangle}
        />
      </div>

      {isLoading ? <p className="text-xs text-stone-500">Loading billing summary…</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <AnalyticsBoard
        widgetId="board-billing-status-breakdown"
        title="Status breakdown"
        subtitle={`Scoped to document dates in the selected range · revenue ${formatMoneyThb(current?.revenue)}`}
        icon={Receipt}
        iconBgColor="bg-[#FDF6EB]"
        iconColor="text-[#B07D2E]"
      >
        <BillingSummaryCards summary={current} />
      </AnalyticsBoard>
    </div>
  );
}

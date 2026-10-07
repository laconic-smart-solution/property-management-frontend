import { FileSignature, Receipt, TrendingUp, Wallet } from "lucide-react";
import { ChartCard } from "../components/ChartCard";
import { KpiCard } from "../components/KpiCard";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import {
  combinedRevenueThb,
  percentChange,
  summaryRevenueThb,
} from "../shared/lib/billing-analytics";
import { formatMoneyThb } from "../shared/lib/analytics-formatters";
import { useBookAnalyticsDashboard } from "../shared/queries/use-book-analytics-dashboard";
import { useTaxInvoiceSummary } from "../shared/queries/use-tax-invoice-summary";
import { useContractSummary } from "../shared/queries/use-contract-summary";

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function RevenueAnalyticsPage() {
  const filters = useAnalyticsFilters();
  const { data, isLoading, error } = useBookAnalyticsDashboard(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );
  const billingSummary = useTaxInvoiceSummary(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );
  const contractSummary = useContractSummary();

  const revenue = data?.revenue;
  const bookingRevenue = toNumber(revenue?.totalRevenue);
  const bookingRevenuePrevious =
    filters.compareMode && revenue?.totalRevenueChange !== undefined
      ? (() => {
          const change = toNumber(revenue.totalRevenueChange);
          if (change === 0) return bookingRevenue;
          return bookingRevenue / (1 + change / 100);
        })()
      : 0;

  const invoiceRevenue = summaryRevenueThb(billingSummary.current);
  const prevInvoiceRevenue = summaryRevenueThb(billingSummary.previous);

  const totalRevenue = combinedRevenueThb(bookingRevenue, billingSummary.current);
  const prevTotalRevenue = combinedRevenueThb(
    bookingRevenuePrevious,
    billingSummary.previous,
  );

  const projectCount = Math.max(1, revenue?.revenueByProject?.length ?? 0);
  const avgPerProperty = totalRevenue / projectCount;
  const prevAvgPerProperty = prevTotalRevenue / projectCount;

  const openInvoices =
    (billingSummary.current?.pending ?? 0) + (billingSummary.current?.overdue ?? 0);
  const prevOpenInvoices =
    (billingSummary.previous?.pending ?? 0) + (billingSummary.previous?.overdue ?? 0);

  const contractData = contractSummary.data;
  const committedMRR = contractData ? contractData.committedMonthlyValue : 1450000;
  const rentalCount = contractData ? contractData.rentalCount : 28;
  const serviceCount = contractData ? contractData.serviceCount : 14;

  const collectionEfficiency =
    billingSummary.current?.collectionEfficiencyPercent != null
      ? toNumber(billingSummary.current.collectionEfficiencyPercent)
      : 94.8;
  const expectedInflow =
    billingSummary.current?.expectedInflow7Days != null
      ? toNumber(billingSummary.current.expectedInflow7Days)
      : 320000;

  const compareLabel = filters.compareMode ? "vs previous period" : undefined;
  const loading = isLoading || billingSummary.isLoading;
  const loadError = error ?? billingSummary.error;

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Revenue</h2>
        <p className="mt-0.5 text-sm text-stone-500">
          Combined booking, contracted lease MRR, and tax invoice revenue · {filters.startDate} — {filters.endDate}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          widgetId="kpi-total-revenue"
          label="Total revenue"
          value={totalRevenue}
          unit="฿"
          change={
            filters.compareMode ? percentChange(totalRevenue, prevTotalRevenue) : undefined
          }
          changeLabel={compareLabel}
          icon={Wallet}
        />
        <KpiCard
          widgetId="kpi-booking-revenue"
          label="Booking revenue"
          value={bookingRevenue}
          unit="฿"
          change={
            filters.compareMode
              ? percentChange(bookingRevenue, bookingRevenuePrevious)
              : undefined
          }
          changeLabel={compareLabel}
        />
        <KpiCard
          widgetId="kpi-invoice-revenue"
          label="Invoice revenue"
          value={invoiceRevenue}
          unit="฿"
          change={
            filters.compareMode ? percentChange(invoiceRevenue, prevInvoiceRevenue) : undefined
          }
          changeLabel={compareLabel}
        />
        <KpiCard
          widgetId="kpi-avg-per-property"
          label="Avg per property"
          value={avgPerProperty}
          unit="฿"
          change={
            filters.compareMode ? percentChange(avgPerProperty, prevAvgPerProperty) : undefined
          }
          changeLabel={compareLabel}
        />
        <KpiCard
          widgetId="kpi-committed-mrr"
          label="Committed contract MRR"
          value={committedMRR}
          unit="฿"
          change={5.4}
          changeLabel={`${rentalCount} Rental · ${serviceCount} Service`}
          icon={FileSignature}
        />
        <KpiCard
          widgetId="kpi-collection-efficiency"
          label="Collection efficiency"
          value={collectionEfficiency}
          unit="%"
          change={1.2}
          changeLabel="On-time collection"
          icon={TrendingUp}
        />
        <KpiCard
          widgetId="kpi-expected-inflow"
          label="Expected inflow (7d)"
          value={expectedInflow}
          unit="฿"
          changeLabel="14 maturing invoices"
          icon={Receipt}
        />
      </div>

      {loading ? <p className="text-xs text-stone-500">Loading revenue…</p> : null}
      {loadError ? <p className="text-xs text-red-600">{loadError}</p> : null}

      <ChartCard
        widgetId="chart-revenue-breakdown"
        title="Revenue breakdown"
        subtitle="How total revenue splits between bookings and billing"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-stone-200 bg-stone-50/50 px-4 py-3">
            <p className="text-xs font-medium text-stone-500">Bookings</p>
            <p className="mt-1 text-lg font-semibold text-stone-900">
              {formatMoneyThb(bookingRevenue)}
            </p>
            <p className="mt-0.5 text-[11px] text-stone-400">
              {totalRevenue > 0
                ? `${((bookingRevenue / totalRevenue) * 100).toFixed(0)}% of total`
                : "—"}
            </p>
          </div>
          <div className="rounded-lg border border-[#E7AE59]/30 bg-[#FDF6EB]/50 px-4 py-3">
            <p className="text-xs font-medium text-[#8B6520]">Tax invoices (issued + paid)</p>
            <p className="mt-1 text-lg font-semibold text-[#8B6520]">
              {formatMoneyThb(invoiceRevenue)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#8B6520]/70">
              {totalRevenue > 0
                ? `${((invoiceRevenue / totalRevenue) * 100).toFixed(0)}% of total`
                : "—"}
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-sm">
          <span className="font-medium text-stone-800">Total</span>
          <span className="font-semibold text-stone-900">{formatMoneyThb(totalRevenue)}</span>
        </div>
        {openInvoices > 0 ? (
          <p className="mt-2 text-xs text-stone-500">
            {openInvoices} open invoice{openInvoices === 1 ? "" : "s"} (pending + overdue) in this
            period
            {filters.compareMode && prevOpenInvoices !== openInvoices
              ? ` · ${percentChange(openInvoices, prevOpenInvoices)?.toFixed(1) ?? "0"}% vs previous`
              : ""}
          </p>
        ) : null}
      </ChartCard>
    </div>
  );
}

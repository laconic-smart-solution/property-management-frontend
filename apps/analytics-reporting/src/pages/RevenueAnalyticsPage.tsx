import { Bar, Doughnut, Line, Scatter } from "react-chartjs-2";
import "../lib/chartjs";
import { ChartCard } from "../components/ChartCard";
import { KpiCard } from "../components/KpiCard";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { useBookAnalyticsDashboard } from "../shared/queries/use-book-analytics-dashboard";
import { CHART_COLORS } from "../shared/lib/analytics.constants";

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
  const overview = data?.overview;
  const revenue = data?.revenue;
  const trend = overview?.revenueTrend ?? [];
  const totalRevenue = toNumber(revenue?.totalRevenue);
  const totalRevenueChange = toNumber(revenue?.totalRevenueChange);
  const avgPerUnit = toNumber(revenue?.averagePerUnit);
  const outstanding = toNumber(revenue?.outstanding);
  const ytdGrowth = toNumber(revenue?.ytdGrowth);
  const revenueByProjectData = revenue?.revenueByProject ?? [];
  const revenueScatterData = revenue?.revenueScatter ?? [];
  const outstandingPaymentBuckets = revenue?.outstandingBuckets ?? [];

  return (
    <div className="space-y-4 pb-8">
      <div>
        <h2 className="text-xl font-semibold text-stone-900">Revenue</h2>
        <p className="mt-0.5 text-sm text-stone-500">Financial performance deep dive</p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total revenue" value={totalRevenue} unit="฿" change={totalRevenueChange} />
        <KpiCard label="Avg per unit" value={avgPerUnit} unit="฿" change={3.1} />
        <KpiCard label="Outstanding" value={outstanding} unit="฿" change={-2.2} />
        <KpiCard label="YTD growth" value={ytdGrowth} unit="%" change={4.8} />
      </div>
      {isLoading ? <p className="text-xs text-stone-500">Loading analytics...</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Revenue trend with comparison" subtitle={filters.compareMode ? "Current vs previous period" : "Current period"}>
          <div className="h-[260px]">
            <Line
              data={{
                labels: trend.map((d) => d.date.slice(5)),
                datasets: [
                  {
                    label: "Revenue",
                    data: trend.map((d) => toNumber(d.revenue)),
                    borderColor: CHART_COLORS.gold,
                    borderWidth: 2,
                    pointRadius: 0,
                    tension: 0.35,
                  },
                  ...(filters.compareMode
                    ? [
                        {
                          label: "Previous revenue",
                          data: trend.map((d) => toNumber(d.previousRevenue)),
                          borderColor: CHART_COLORS.stone400,
                          borderWidth: 1.5,
                          pointRadius: 0,
                          tension: 0.35,
                          borderDash: [4, 4] as number[],
                        },
                      ]
                    : []),
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  x: { ticks: { color: CHART_COLORS.stone500, maxTicksLimit: 6 }, grid: { display: false } },
                  y: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "#E7E5E4" } },
                },
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Revenue by project" subtitle="Side-by-side comparison">
          <div className="h-[260px]">
            <Bar
              data={{
                labels: revenueByProjectData.map((item) => item.label),
                datasets: [
                  {
                    label: "Revenue",
                    data: revenueByProjectData.map((item) => toNumber(item.value)),
                    backgroundColor: CHART_COLORS.indigo,
                    borderRadius: 4,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { ticks: { color: CHART_COLORS.stone500 }, grid: { display: false } },
                  y: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "#E7E5E4" } },
                },
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Revenue per square meter" subtitle="Unit efficiency scatter plot">
          <div className="h-[260px]">
            <Scatter
              data={{
                datasets: [
                  {
                    label: "Units",
                    data: revenueScatterData.map((item) => ({
                      x: toNumber(item.x),
                      y: toNumber(item.y),
                    })),
                    backgroundColor: CHART_COLORS.violet,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                scales: {
                  x: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "#E7E5E4" } },
                  y: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "#E7E5E4" } },
                },
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Outstanding payments breakdown" subtitle="Current / 30 / 60 / 90+ days">
          <div className="h-[260px]">
            <Doughnut
              data={{
                labels: outstandingPaymentBuckets.map((item) => item.label),
                datasets: [
                  {
                    data: outstandingPaymentBuckets.map((item) => toNumber(item.value)),
                    backgroundColor: [
                      CHART_COLORS.teal,
                      CHART_COLORS.orange,
                      CHART_COLORS.red,
                      CHART_COLORS.stone400,
                    ],
                    borderWidth: 0,
                  },
                ],
              }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }}
            />
          </div>
        </ChartCard>
      </div>
    </div>
  );
}

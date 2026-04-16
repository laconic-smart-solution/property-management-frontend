import {
  Activity,
  AlertCircle,
  Download,
  LogIn,
  LogOut,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import "../lib/chartjs";
import { ChartCard } from "../components/ChartCard";
import { KpiCard } from "../components/KpiCard";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { useBookAnalyticsDashboard } from "../shared/queries/use-book-analytics-dashboard";
import { CHART_COLORS } from "../shared/lib/analytics.constants";
import { formatCurrency, formatRelative } from "../shared/lib/analytics-formatters";
import { Button } from "@repo/ui";

function toNumber(value: unknown, fallback = 0): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function OpsStat({ label, value, icon: Icon }: { label: string; value: number; icon: any }) {
  return (
    <div className="rounded-lg border border-stone-200 bg-white px-3 py-2">
      <div className="flex items-center gap-1.5 text-stone-500">
        <Icon className="size-3.5" />
        <span className="text-[11px]">{label}</span>
      </div>
      <p className="mt-1 text-lg font-semibold text-stone-900">{value}</p>
    </div>
  );
}

export function OverviewPage() {
  const filters = useAnalyticsFilters();
  const { data, isLoading, error } = useBookAnalyticsDashboard(
    filters.startDate,
    filters.endDate,
    filters.compareMode,
  );
  const updatedAt = formatRelative(new Date(Date.now() - 35_000));

  const overview = data?.overview;
  const trend = overview?.revenueTrend ?? [];
  const bookingSources = overview?.bookingSources ?? [];
  const topUnits = overview?.topUnits ?? [];
  const ops = overview?.todayOps ?? {
    checkInsToday: 0,
    checkOutsToday: 0,
    inHouseGuests: 0,
    pendingBookings: 0,
    openTickets: 0,
    overduePayments: 0,
  };
  const totalBookings = bookingSources.reduce((sum, item) => sum + toNumber(item.value), 0);

  const totalRevenue = overview
    ? {
        value: toNumber(overview.kpis.totalRevenue.value),
        change: toNumber(overview.kpis.totalRevenue.change),
        sparkline: overview.kpis.totalRevenue.sparkline.map((x) => toNumber(x)),
      }
    : { value: 0, change: 0, sparkline: [] as number[] };
  const occupancyRate = overview
    ? {
        value: toNumber(overview.kpis.occupancyRate.value),
        change: toNumber(overview.kpis.occupancyRate.change),
        sparkline: overview.kpis.occupancyRate.sparkline.map((x) => toNumber(x)),
      }
    : { value: 0, change: 0, sparkline: [] as number[] };
  const totalBookingsKpi = overview
    ? {
        value: toNumber(overview.kpis.totalBookings.value),
        change: toNumber(overview.kpis.totalBookings.change),
        sparkline: overview.kpis.totalBookings.sparkline.map((x) => toNumber(x)),
      }
    : { value: 0, change: 0, sparkline: [] as number[] };
  const activeTenants = overview
    ? {
        value: toNumber(overview.kpis.activeTenants.value),
        change: toNumber(overview.kpis.activeTenants.change),
        sparkline: overview.kpis.activeTenants.sparkline.map((x) => toNumber(x)),
      }
    : { value: 0, change: 0, sparkline: [] as number[] };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Overview</h2>
          <p className="mt-0.5 text-sm text-stone-500">
            Key metrics across all properties and operations
          </p>
        </div>
        <Button variant="outline" size="sm">
          <Download className="mr-1.5 size-3.5" />
          Export
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total revenue" value={totalRevenue.value} unit="฿" change={totalRevenue.change} changeLabel="vs last month" icon={Wallet} sparkline={totalRevenue.sparkline} />
        <KpiCard label="Occupancy rate" value={occupancyRate.value} unit="%" change={occupancyRate.change} changeLabel="vs last month" icon={Activity} sparkline={occupancyRate.sparkline} />
        <KpiCard label="Total bookings" value={totalBookingsKpi.value} change={totalBookingsKpi.change} changeLabel="vs last month" icon={LogIn} sparkline={totalBookingsKpi.sparkline} />
        <KpiCard label="Active tenants" value={activeTenants.value} change={activeTenants.change} changeLabel="vs last month" icon={Users} sparkline={activeTenants.sparkline} />
      </div>

      {isLoading ? <p className="text-xs text-stone-500">Loading analytics...</p> : null}
      {error ? <p className="text-xs text-red-600">{error}</p> : null}

      <div className="rounded-xl border border-[#E7AE59]/30 bg-gradient-to-r from-[#FDF6EB] to-white p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#E7AE59]">
              <Activity className="size-4 text-white" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Today's operations</h3>
              <p className="text-[11px] text-stone-500">Live · Last updated {updatedAt}</p>
            </div>
          </div>
          <span className="flex items-center gap-1 text-[11px] text-teal-600">
            <span className="size-1.5 animate-pulse rounded-full bg-teal-500" />
            Live
          </span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-6">
          <OpsStat icon={LogIn} label="Check-ins today" value={ops.checkInsToday} />
          <OpsStat icon={LogOut} label="Check-outs today" value={ops.checkOutsToday} />
          <OpsStat icon={Users} label="In-house guests" value={ops.inHouseGuests} />
          <OpsStat icon={Activity} label="Pending bookings" value={ops.pendingBookings} />
          <OpsStat icon={Wrench} label="Open tickets" value={ops.openTickets} />
          <OpsStat icon={AlertCircle} label="Overdue payments" value={ops.overduePayments} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="Revenue trend" subtitle={`Daily revenue (${filters.activePreset})`}>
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
                plugins: {
                  legend: { display: false },
                  tooltip: {
                    callbacks: {
                      label: (ctx) =>
                        `${ctx.dataset.label}: ${formatCurrency(Number(ctx.parsed.y ?? 0))}`,
                    },
                  },
                },
                scales: {
                  x: { ticks: { color: CHART_COLORS.stone500, maxTicksLimit: 6 }, grid: { display: false } },
                  y: {
                    ticks: {
                      color: CHART_COLORS.stone500,
                      callback: (v) => formatCurrency(Number(v ?? 0)),
                    },
                    grid: { color: "#E7E5E4" },
                  },
                },
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Occupancy rate" subtitle="Percentage of units occupied over time">
          <div className="h-[260px]">
            <Line
              data={{
                labels: trend.map((d) => d.date.slice(5)),
                datasets: [
                  {
                    label: "Occupancy",
                    data: trend.map((d) => toNumber(d.occupancy)),
                    borderColor: CHART_COLORS.teal,
                    backgroundColor: "rgba(13, 148, 136, 0.2)",
                    fill: true,
                    pointRadius: 0,
                    tension: 0.35,
                  },
                ],
              }}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { ticks: { color: CHART_COLORS.stone500, maxTicksLimit: 6 }, grid: { display: false } },
                  y: { min: 0, max: 100, ticks: { color: CHART_COLORS.stone500, callback: (v) => `${v}%` }, grid: { color: "#E7E5E4" } },
                },
              }}
            />
          </div>
        </ChartCard>

        <ChartCard title="Bookings by source" subtitle="Where your bookings come from">
          <div className="h-[260px]">
            <Doughnut
              data={{
                labels: bookingSources.map((entry) => entry.source),
                datasets: [
                  {
                    data: bookingSources.map((entry) => toNumber(entry.value)),
                    backgroundColor: bookingSources.map(
                      (_, i) => CHART_COLORS.series[i % CHART_COLORS.series.length],
                    ),
                    borderWidth: 0,
                  },
                ],
              }}
              options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: "bottom" } } }}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
            {bookingSources.map((entry, i) => (
              <div key={entry.source} className="flex items-center gap-1.5">
                <span
                  className="size-2 rounded-sm"
                  style={{ backgroundColor: CHART_COLORS.series[i % CHART_COLORS.series.length] }}
                />
                <span className="text-xs text-stone-600">{entry.source}</span>
                <span className="text-xs font-medium text-stone-900">
                  {totalBookings > 0 ? ((toNumber(entry.value) / totalBookings) * 100).toFixed(0) : 0}%
                </span>
              </div>
            ))}
          </div>
        </ChartCard>

        <ChartCard title="Top performing units" subtitle="By revenue this period">
          <div className="h-[260px]">
            <Bar
              data={{
                labels: topUnits.map((d) => d.unit),
                datasets: [
                  {
                    label: "Revenue",
                    data: topUnits.map((d) => toNumber(d.revenue)),
                    backgroundColor: CHART_COLORS.gold,
                    borderRadius: 4,
                  },
                ],
              }}
              options={{
                indexAxis: "y",
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { ticks: { color: CHART_COLORS.stone500 }, grid: { color: "#E7E5E4" } },
                  y: { ticks: { color: CHART_COLORS.stone700 }, grid: { display: false } },
                },
              }}
            />
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Recent activity">
        <div className="space-y-2">
          {(data?.activityFeed ?? []).map((item) => (
            <div key={`${item.at}-${item.text}`} className="flex items-start gap-2 text-sm">
              <span
                className={`mt-1.5 size-2 rounded-full ${
                  item.type === "success"
                    ? "bg-teal-500"
                    : item.type === "danger"
                      ? "bg-red-500"
                      : item.type === "info"
                        ? "bg-indigo-500"
                        : "bg-stone-400"
                }`}
              />
              <span className="w-20 text-xs text-stone-400">{item.at}</span>
              <span className="text-stone-700">{item.text}</span>
            </div>
          ))}
        </div>
      </ChartCard>
    </div>
  );
}

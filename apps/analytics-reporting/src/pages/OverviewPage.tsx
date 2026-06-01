import {
  Activity,
  AlertCircle,
  Building2,
  Download,
  LogIn,
  LogOut,
  Receipt,
  Users,
  Wallet,
  Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import "../lib/chartjs";
import { BillingSummaryCards } from "../components/BillingSummaryCards";
import { ChartCard } from "../components/ChartCard";
import { KpiCard } from "../components/KpiCard";
import { useAnalyticsFilters } from "../components/AnalyticsShell";
import { summaryRevenueThb } from "../shared/lib/billing-analytics";
import { useBookAnalyticsDashboard } from "../shared/queries/use-book-analytics-dashboard";
import { useTaxInvoiceSummary } from "../shared/queries/use-tax-invoice-summary";
import { usePrtyOccupancyLive, usePrtyOccupancyTimeseries } from "../shared/queries/use-prty-occupancy";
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
  const occupancyLive = usePrtyOccupancyLive(true);
  const occupancyTrend = usePrtyOccupancyTimeseries(
    { startDate: filters.startDate, endDate: filters.endDate },
    true,
  );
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

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard label="Booking revenue" value={totalRevenue.value} unit="฿" change={totalRevenue.change} changeLabel="vs last month" icon={Wallet} sparkline={totalRevenue.sparkline} />
        <KpiCard label="Total bookings" value={totalBookingsKpi.value} change={totalBookingsKpi.change} changeLabel="vs last month" icon={LogIn} sparkline={totalBookingsKpi.sparkline} />
        <KpiCard label="Active tenants" value={activeTenants.value} change={activeTenants.change} changeLabel="vs last month" icon={Users} sparkline={activeTenants.sparkline} />
      </div>

      <div className="rounded-xl border border-stone-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex size-8 items-center justify-center rounded-lg bg-[#FDF6EB]">
              <Receipt className="size-4 text-[#B07D2E]" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-stone-900">Billing & Payment</h3>
              <p className="text-xs text-stone-500">
                Tax invoices · {filters.startDate} — {filters.endDate}
              </p>
            </div>
          </div>
          <Link
            to="/analytics/billing"
            className="text-xs font-medium text-[#B07D2E] hover:text-[#8B6520]"
          >
            View billing analytics →
          </Link>
        </div>
        {billingSummary.isLoading ? (
          <p className="text-xs text-stone-500">Loading billing summary…</p>
        ) : billingSummary.error ? (
          <p className="text-xs text-red-600">{billingSummary.error}</p>
        ) : (
          <>
            <div className="mb-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <KpiCard
                label="Invoice revenue"
                value={summaryRevenueThb(billingSummary.current)}
                unit="฿"
                icon={Receipt}
              />
              <KpiCard label="Paid" value={billingSummary.current?.paid ?? 0} icon={Receipt} />
              <KpiCard label="Pending" value={billingSummary.current?.pending ?? 0} icon={Receipt} />
              <KpiCard label="Overdue" value={billingSummary.current?.overdue ?? 0} icon={Receipt} />
            </div>
            <BillingSummaryCards summary={billingSummary.current} />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <KpiCard
          label="Portfolio occupancy"
          value={occupancyLive.data?.portfolio.occupancyRatePercent ?? 0}
          unit="%"
          change={
            occupancyLive.data?.monthOverMonth.changePercentPoints === null ||
            occupancyLive.data?.monthOverMonth.changePercentPoints === undefined
              ? undefined
              : occupancyLive.data.monthOverMonth.changePercentPoints
          }
          changeLabel={`vs ${occupancyLive.data?.monthOverMonth.previousPeriodLabel ?? "prior month"} (daily avg.)`}
          icon={Building2}
        />
        <div className="lg:col-span-2">
          <ChartCard
            title="Occupancy trend"
            subtitle={`Occupied ÷ total units · ${filters.activePreset}${occupancyTrend.data?.points.some((p) => p.live) ? " (today: live)" : ""}`}
          >
            {occupancyTrend.isLoading ? (
              <p className="text-xs text-stone-500">Loading occupancy…</p>
            ) : occupancyTrend.error ? (
              <p className="text-xs text-red-600">{occupancyTrend.error}</p>
            ) : (
              <div className="h-[220px]">
                <Line
                  data={{
                    labels: (occupancyTrend.data?.points ?? []).map((p) => p.date.slice(5)),
                    datasets: [
                      {
                        label: "Occupancy %",
                        data: (occupancyTrend.data?.points ?? []).map((p) => toNumber(p.occupancyRatePercent)),
                        borderColor: CHART_COLORS.gold,
                        borderWidth: 2,
                        pointRadius: 0,
                        tension: 0.35,
                        segment: {
                          borderDash: (ctx) =>
                            (occupancyTrend.data?.points[ctx.p1DataIndex]?.live ? [4, 4] : undefined) as
                              | number[]
                              | undefined,
                        },
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                      legend: { display: false },
                      tooltip: {
                        callbacks: {
                          label: (ctx) => {
                            const p = occupancyTrend.data?.points[ctx.dataIndex];
                            const live = p?.live ? " (live)" : "";
                            return `${ctx.dataset.label}: ${Number(ctx.parsed.y ?? 0).toFixed(1)}%${live}`;
                          },
                        },
                      },
                    },
                    scales: {
                      x: { ticks: { color: CHART_COLORS.stone500, maxTicksLimit: 8 }, grid: { display: false } },
                      y: {
                        min: 0,
                        max: 100,
                        ticks: { color: CHART_COLORS.stone500, callback: (v) => `${v}%` },
                        grid: { color: "#E7E5E4" },
                      },
                    },
                  }}
                />
              </div>
            )}
          </ChartCard>
        </div>
      </div>

      {occupancyLive.data && occupancyLive.data.byProject.length > 0 ? (
        <ChartCard title="By property (live)" subtitle="Occupancy from current unit status (OCCUPIED ÷ total)">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-xs text-stone-500">
                  <th className="py-2 pr-4 font-medium">Property</th>
                  <th className="py-2 pr-4 font-medium">Occupied</th>
                  <th className="py-2 pr-4 font-medium">Total units</th>
                  <th className="py-2 font-medium">Rate</th>
                </tr>
              </thead>
              <tbody>
                {occupancyLive.data.byProject.map((row) => (
                  <tr key={row.projectId ?? row.projectName} className="border-b border-stone-100">
                    <td className="py-2 pr-4 text-stone-800">{row.projectName ?? "—"}</td>
                    <td className="py-2 pr-4">{row.occupiedUnits}</td>
                    <td className="py-2 pr-4">{row.totalUnits}</td>
                    <td className="py-2 font-medium text-stone-900">{row.occupancyRatePercent.toFixed(1)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {occupancyLive.data.byBuilding.length > 0 ? (
            <details className="mt-3 text-xs text-stone-500">
              <summary className="cursor-pointer select-none text-stone-600 hover:text-stone-800">
                Show buildings ({occupancyLive.data.byBuilding.length})
              </summary>
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-stone-600">
                {occupancyLive.data.byBuilding.map((b) => (
                  <li key={b.buildingId}>
                    {b.projectName} · {b.buildingName}: {b.occupancyRatePercent.toFixed(1)}% ({b.occupiedUnits}/
                    {b.totalUnits})
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
        </ChartCard>
      ) : null}

      {occupancyLive.error ? (
        <p className="text-xs text-amber-700">
          Occupancy could not be loaded ({occupancyLive.error}). Ensure organization context and unit statuses include
          OCCUPIED where leased.
        </p>
      ) : null}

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

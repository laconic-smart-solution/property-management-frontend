import { BarChart3 } from "lucide-react";
import type { ChartOptions } from "chart.js";
import { Bar } from "react-chartjs-2";
import { Skeleton } from "@repo/ui";
import "@dashboard/lib/chartjs";
import { DASHBOARD_TILE_CLASS } from "@dashboard/components/bento/bento-shared";
import { resolveCssVar } from "@dashboard/lib/resolve-css-var";
import type { DashboardFilters } from "@dashboard/shared/lib/dashboard-filters";
import { useDashboardCharts } from "@dashboard/shared/queries/dashboard.query";
import type { DashboardChart } from "@dashboard/shared/types/dashboard-api.types";

const BOOKING_VOLUME_CODE = "dashboard.booking_volume_trend";
const REVENUE_TREND_CODE = "dashboard.invoice_revenue_trend";

const compactCurrency = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "THB",
  currencyDisplay: "narrowSymbol",
  notation: "compact",
  maximumFractionDigits: 1,
});

function sparkOptions(format: "count" | "currency"): ChartOptions<"bar"> {
  return {
    responsive: true,
    maintainAspectRatio: false,
    layout: { padding: 0 },
    plugins: {
      legend: { display: false },
      tooltip: {
        displayColors: false,
        callbacks: {
          label: (item) => {
            const value = typeof item.parsed.y === "number" ? item.parsed.y : 0;
            return format === "currency" ? compactCurrency.format(value) : value.toLocaleString();
          },
        },
      },
    },
    scales: {
      x: { display: false },
      y: { display: false, beginAtZero: true },
    },
  };
}

function SparkBarChart({
  chart,
  format,
}: {
  chart: DashboardChart;
  format: "count" | "currency";
}) {
  const series = chart.series ?? [];
  const barColor = resolveCssVar("--muted-foreground", "#a8a29a");

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-stone-700">{chart.permission.name}</p>
      <div className="h-28">
        <Bar
          data={{
            labels: series.map((point) => point.label),
            datasets: [
              {
                data: series.map((point) => point.value),
                backgroundColor: barColor,
                borderWidth: 0,
                borderRadius: 0,
                barPercentage: 0.72,
                categoryPercentage: 0.78,
              },
            ],
          }}
          options={sparkOptions(format)}
        />
      </div>
    </div>
  );
}

export function OperationsAnalyticsCharts({ filters }: { filters: DashboardFilters }) {
  const chartsQuery = useDashboardCharts(filters);
  const charts = chartsQuery.data ?? [];
  const bookingVolume = charts.find((chart) => chart.permission.code === BOOKING_VOLUME_CODE);
  const revenueTrend = charts.find((chart) => chart.permission.code === REVENUE_TREND_CODE);

  if (chartsQuery.isError || (!chartsQuery.isLoading && !bookingVolume && !revenueTrend)) {
    return null;
  }

  return (
    <section className={`${DASHBOARD_TILE_CLASS} space-y-4 p-5`}>
      <div className="flex items-center gap-2 text-stone-900">
        <span className="flex size-8 items-center justify-center rounded-lg bg-stone-100 text-stone-600">
          <BarChart3 className="size-4" aria-hidden />
        </span>
        <h2 className="text-sm font-semibold">Analytics</h2>
      </div>
      {chartsQuery.isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Skeleton className="h-36" />
          <Skeleton className="h-36" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {bookingVolume ? <SparkBarChart chart={bookingVolume} format="count" /> : null}
          {revenueTrend ? (
            <SparkBarChart
              chart={{
                ...revenueTrend,
                permission: { ...revenueTrend.permission, name: "Revenue trend" },
              }}
              format="currency"
            />
          ) : null}
        </div>
      )}
    </section>
  );
}

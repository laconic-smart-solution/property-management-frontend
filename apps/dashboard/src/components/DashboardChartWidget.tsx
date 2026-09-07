import { DashboardBarListChart } from "@dashboard/components/charts/DashboardBarListChart";
import { DashboardBookingVolumeChart } from "@dashboard/components/charts/DashboardBookingVolumeChart";
import { DashboardDonutChart } from "@dashboard/components/charts/DashboardDonutChart";
import { DashboardMeterChart } from "@dashboard/components/charts/DashboardMeterChart";
import { DashboardTrendChart } from "@dashboard/components/charts/DashboardTrendChart";
import { chartKindFor, type DashboardChartKind } from "@dashboard/shared/lib/dashboard-chart-kind";
import type { DashboardChart } from "@dashboard/shared/types/dashboard-api.types";

type Headline = { value: string; caption: string };

/** Structural, not the Operations-specific `DashboardSectionMeta` — this
 * widget is shared across every dashboard tab, each with its own section
 * meta shape (Operations' `DashboardSectionMeta`, Inventory's
 * `InventorySectionMeta`, ...), so it only asks for what it actually uses. */
type ChartSectionMeta = { label: string; accentVar: string };

function computeHeadline(chart: DashboardChart, kind: DashboardChartKind): Headline | null {
  if (kind === "line" && chart.series?.length) {
    const first = chart.series[0]!;
    const last = chart.series[chart.series.length - 1]!;
    const deltaPercent =
      first.value !== 0 ? Math.round(((last.value - first.value) / first.value) * 100) : null;
    return {
      value: last.value.toLocaleString(),
      caption:
        deltaPercent == null
          ? `as of ${last.label}`
          : `${deltaPercent >= 0 ? "+" : ""}${deltaPercent}% since ${first.label}`,
    };
  }

  if (kind === "bar" && chart.series?.length) {
    const total = chart.series.reduce((sum, point) => sum + point.value, 0);
    const peak = chart.series.reduce((max, point) => (point.value > max.value ? point : max));
    return { value: total.toLocaleString(), caption: `peak ${peak.label}: ${peak.value}` };
  }

  if (kind === "barlist" && chart.breakdown?.length) {
    const total = chart.breakdown.reduce((sum, slice) => sum + slice.value, 0);
    const top = chart.breakdown.reduce((max, slice) => (slice.value > max.value ? slice : max));
    return { value: total.toLocaleString(), caption: `${top.label.toLowerCase()} leads: ${top.value}` };
  }

  return null;
}

export function DashboardChartWidget({
  chart,
  section,
}: {
  chart: DashboardChart;
  section: ChartSectionMeta;
}) {
  const kind = chartKindFor(chart);
  const headline = computeHeadline(chart, kind);
  const fillsChartBox =
    kind === "line" ||
    kind === "bar" ||
    kind === "meter" ||
    kind === "donut" ||
    chart.permission.code.includes("booking_volume");

  return (
    <div className="flex h-full min-h-0 flex-col p-5">
      <div className="flex shrink-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: `var(${section.accentVar})` }}
              aria-hidden
            />
            <p className="truncate text-[11px] font-medium tracking-wide text-stone-400 uppercase">
              {section.label}
            </p>
          </div>
          <p className="line-clamp-2 text-sm font-semibold text-stone-800">{chart.permission.name}</p>
        </div>
        {headline ? (
          <div className="min-w-0 shrink-0 text-right">
            <p className="text-lg font-semibold leading-none text-stone-900">
              {headline.value}
            </p>
            <p className="mt-0.5 max-w-[11rem] text-[10px] text-stone-400">{headline.caption}</p>
          </div>
        ) : null}
      </div>

      <div
        className={`relative mt-4 min-h-0 flex-1 ${fillsChartBox ? "min-h-[11rem]" : ""}`}
      >
        <div className={fillsChartBox ? "absolute inset-0" : "h-full min-h-0 overflow-y-auto"}>
          {chart.permission.code.includes("booking_volume") ? (
            <DashboardBookingVolumeChart chart={chart} />
          ) : kind === "line" || kind === "bar" ? (
            <DashboardTrendChart chart={chart} />
          ) : kind === "meter" ? (
            <DashboardMeterChart chart={chart} />
          ) : kind === "donut" ? (
            <DashboardDonutChart chart={chart} />
          ) : kind === "barlist" ? (
            <DashboardBarListChart chart={chart} />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-stone-400">
              No data
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

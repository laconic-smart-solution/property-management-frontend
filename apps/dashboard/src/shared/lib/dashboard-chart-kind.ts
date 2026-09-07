import type { DashboardChart } from "@dashboard/shared/types/dashboard-api.types";

export type DashboardChartKind = "line" | "bar" | "meter" | "donut" | "barlist" | "empty";

/**
 * Picks a visual form by what the data actually supports: a running series
 * (`*_trend`) is a line chart, a period-bucket series is a bar chart, a 2-way
 * ratio (e.g. Active vs Inactive) is a meter (not a 2-slice pie), a handful of
 * categories reads fine as a donut, and 4+ categories are denser as a bar list.
 * Shared between the widget (which sub-component to render) and the page
 * (how to lay widgets out), so the two never disagree on what a chart "is."
 */
export function chartKindFor(chart: DashboardChart): DashboardChartKind {
  if (chart.series) {
    return chart.permission.code.endsWith("_trend") ? "line" : "bar";
  }
  const breakdownLength = chart.breakdown?.length ?? 0;
  if (breakdownLength === 2) return "meter";
  if (breakdownLength >= 4) return "barlist";
  if (breakdownLength > 0) return "donut";
  return "empty";
}

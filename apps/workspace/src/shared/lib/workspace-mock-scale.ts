import {
  buildChartSeriesBuckets,
  daysInWorkspaceRange,
  type WorkspaceDatePreset,
  type WorkspaceDateRange,
} from "@workspace/shared/lib/workspace-date-range";
import type { WorkspaceChartPoint } from "@workspace/shared/types/workspace-api.types";

// Baseline mock numbers represent "Monthly". Fixed per-preset multipliers keep
// a given preset stable regardless of what day of the month/year "today" is.
const PRESET_SCALE: Record<Exclude<WorkspaceDatePreset, "custom">, number> = {
  today: 0.08,
  weekly: 0.25,
  monthly: 1,
  yearly: 11,
};
const MONTHLY_REFERENCE_DAYS = 30;
const MIN_SCALE = 0.08;

export function scaleFactorForRange(range: WorkspaceDateRange): number {
  if (range.preset !== "custom") return PRESET_SCALE[range.preset];
  return Math.max(daysInWorkspaceRange(range) / MONTHLY_REFERENCE_DAYS, MIN_SCALE);
}

export function scaleCount(value: number, factor: number): number {
  return Math.max(0, Math.round(value * factor));
}

export function seriesForRange(
  range: WorkspaceDateRange,
  pattern: number[],
  monthlyTotal: number,
): WorkspaceChartPoint[] {
  const buckets = buildChartSeriesBuckets(range);
  const total = scaleCount(monthlyTotal, scaleFactorForRange(range));
  const weights = buckets.map((_, i) => pattern[i % pattern.length] ?? 1);
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  return buckets.map((bucket, i) => ({
    label: bucket.label,
    value: Math.max(0, Math.round((total * weights[i]!) / weightSum)),
  }));
}

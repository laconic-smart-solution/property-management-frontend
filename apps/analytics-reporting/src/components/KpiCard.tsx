import type { LucideIcon } from "lucide-react";
import { Minus, TrendingDown, TrendingUp } from "lucide-react";
import { Line } from "react-chartjs-2";
import "../lib/chartjs";
import { CHART_COLORS } from "../shared/lib/analytics.constants";
import { formatNumber } from "../shared/lib/analytics-formatters";
import { cn } from "@repo/ui";

type KpiCardProps = {
  label: string;
  value: number;
  unit?: string;
  change?: number;
  changeLabel?: string;
  icon?: LucideIcon;
  sparkline?: number[];
};

export function KpiCard({
  label,
  value,
  unit,
  change,
  changeLabel,
  icon: Icon,
  sparkline,
}: KpiCardProps) {
  return (
    <div className="rounded-xl border border-stone-200 bg-white p-4">
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-stone-500">{label}</p>
          <p className="text-2xl font-semibold text-stone-900">
            {unit === "฿" && unit}
            {formatNumber(value)}
            {unit && unit !== "฿" ? ` ${unit}` : ""}
          </p>
        </div>
        {Icon ? (
          <div className="flex size-9 items-center justify-center rounded-lg bg-[#FDF6EB]">
            <Icon className="size-4 text-[#8B6520]" />
          </div>
        ) : null}
      </div>

      {change !== undefined ? (
        <div className="mt-2 flex items-center gap-1.5">
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] font-medium",
              change > 0
                ? "bg-teal-50 text-teal-700"
                : change < 0
                  ? "bg-red-50 text-red-700"
                  : "bg-stone-100 text-stone-600",
            )}
          >
            {change > 0 ? (
              <TrendingUp className="size-3" />
            ) : change < 0 ? (
              <TrendingDown className="size-3" />
            ) : (
              <Minus className="size-3" />
            )}
            {change > 0 ? "+" : ""}
            {change.toFixed(1)}%
          </span>
          <span className="text-[11px] text-stone-400">{changeLabel ?? "vs previous"}</span>
        </div>
      ) : null}

      {sparkline ? (
        <div className="mt-3 h-8">
          <Line
            data={{
              labels: sparkline.map((_, i) => i + 1),
              datasets: [
                {
                  data: sparkline,
                  borderColor: CHART_COLORS.gold,
                  borderWidth: 1.5,
                  pointRadius: 0,
                  tension: 0.35,
                },
              ],
            }}
            options={{
              responsive: true,
              maintainAspectRatio: false,
              plugins: { legend: { display: false }, tooltip: { enabled: false } },
              scales: {
                x: { display: false },
                y: { display: false },
              },
              elements: { line: { borderJoinStyle: "round" } },
            }}
          />
        </div>
      ) : null}
    </div>
  );
}

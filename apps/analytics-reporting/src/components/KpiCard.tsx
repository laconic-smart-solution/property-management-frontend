import type { LucideIcon } from "lucide-react";
import { Minus, Pin, TrendingDown, TrendingUp } from "lucide-react";
import { Line } from "react-chartjs-2";
import "../lib/chartjs";
import { CHART_COLORS } from "../shared/lib/analytics.constants";
import { formatNumber } from "../shared/lib/analytics-formatters";
import { cn, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@repo/ui";
import { usePinnedAnalytics } from "../shared/hooks/usePinnedAnalytics";

type KpiCardProps = {
  widgetId?: string;
  label: string;
  value: number;
  unit?: string;
  change?: number;
  changeLabel?: string;
  icon?: LucideIcon;
  sparkline?: number[];
  className?: string;
};

export function KpiCard({
  widgetId,
  label,
  value,
  unit,
  change,
  changeLabel,
  icon: Icon,
  sparkline,
  className,
}: KpiCardProps) {
  const { isPinned, togglePin } = usePinnedAnalytics();
  const pinned = widgetId ? isPinned(widgetId) : false;

  return (
    <div className={cn("group relative rounded-xl border border-stone-200 bg-white p-4 transition-all hover:shadow-sm", className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <p className="text-xs font-medium text-stone-500">{label}</p>
          <p className="text-2xl font-semibold text-stone-900">
            {unit === "฿" && unit}
            {formatNumber(value)}
            {unit && unit !== "฿" ? ` ${unit}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {widgetId ? (
            <TooltipProvider delayDuration={150}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePin(widgetId);
                    }}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-lg transition-colors",
                      pinned
                        ? "bg-amber-100 text-amber-800 shadow-sm"
                        : "text-stone-300 opacity-0 group-hover:opacity-100 hover:bg-stone-100 hover:text-stone-600",
                    )}
                    aria-label={pinned ? "Unpin from home" : "Pin to home"}
                  >
                    <Pin className={cn("size-3.5", pinned && "fill-current")} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {pinned ? "Unpin from Home dashboard" : "Pin to Home dashboard"}
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : null}
          {Icon ? (
            <div className="flex size-9 items-center justify-center rounded-lg bg-[#FDF6EB]">
              <Icon className="size-4 text-[#8B6520]" />
            </div>
          ) : null}
        </div>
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

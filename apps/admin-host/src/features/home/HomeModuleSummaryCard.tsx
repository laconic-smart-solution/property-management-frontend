import { cn } from "@repo/ui";
import type { ModuleNavItem } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";

export function HomeModuleSummaryCard({
  module,
  summary,
  active,
  isOptimistic,
  isFetching,
  hasFavoriteAction = true,
  className,
}: {
  module: ModuleNavItem;
  summary?: HomeModuleSummary;
  active?: boolean;
  isOptimistic?: boolean;
  isFetching?: boolean;
  hasFavoriteAction?: boolean;
  className?: string;
}) {
  const metrics = (summary?.metrics ?? []).slice(0, 3);
  const showPending = Boolean(isOptimistic || isFetching);

  return (
    <div
      className={cn(
        "group relative flex h-full w-full cursor-pointer flex-col gap-3 rounded-xl border bg-card p-4 text-left shadow-sm transition-all duration-150",
        active
          ? "border-primary bg-primary/5 ring-2 ring-primary/30"
          : "border-border hover:border-primary/50 hover:bg-primary/5 hover:shadow-md",
        className,
      )}
    >
      <div className={cn("flex items-start justify-between gap-2", hasFavoriteAction && "pr-8")}>
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
            )}
          >
            <module.icon className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1 pt-0.5">
            <p className="truncate text-sm font-semibold leading-snug text-foreground">
              {module.label}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {showPending
                ? isOptimistic
                  ? "Updating…"
                  : "Refreshing…"
                : summary
                  ? "Live summary"
                  : "No data"}
            </p>
          </div>
        </div>
      </div>

      {metrics.length > 0 ? (
        <dl
          className={cn(
            "grid grid-cols-3 gap-2 border-t border-border/80 pt-3 transition-opacity",
            showPending && "opacity-70",
          )}
        >
          {metrics.map((metric) => (
            <div key={metric.key} className="min-w-0">
              <dt className="truncate text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                {metric.label}
              </dt>
              <dd className="mt-0.5 truncate text-sm font-semibold tabular-nums text-foreground">
                {formatHomeMetricValue(metric)}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="border-t border-border/80 pt-3 text-xs text-muted-foreground">
          Metrics unavailable
        </p>
      )}
    </div>
  );
}

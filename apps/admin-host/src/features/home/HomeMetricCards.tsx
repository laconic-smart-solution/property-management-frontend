import type { HomeModuleMetric } from "@/features/home/home-module-summary.types";
import { formatHomeMetricValue } from "@/features/home/home-module-summary.map";
import { HomeStaggerGroup, HomeStaggerItem } from "@/features/home/HomeStagger";

export function HomeMetricCards({ metrics }: { metrics: HomeModuleMetric[] }) {
  if (metrics.length === 0) return null;

  return (
    <HomeStaggerGroup className="flex flex-wrap gap-4">
      {metrics.map((metric, index) => (
        <HomeStaggerItem
          key={metric.key}
          custom={index}
          className="w-fit min-w-[160px] rounded-lg border border-border/80 bg-muted/30 px-3 py-2.5"
        >
          <p className="text-xs font-medium text-muted-foreground">
            {metric.label}
          </p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-foreground">
            {formatHomeMetricValue(metric)}
          </p>
        </HomeStaggerItem>
      ))}
    </HomeStaggerGroup>
  );
}

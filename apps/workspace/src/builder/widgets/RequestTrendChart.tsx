import type { MaintenanceRequestTrendData } from "../mock/mockData";
import { GradientPeakChart } from "./GradientPeakChart";
import { TrendBadge } from "./TrendBadge";
import { WidgetLabel } from "./WidgetLabel";

export default function RequestTrendChart({ label, data }: { label: string; data: MaintenanceRequestTrendData }) {
  const series = data.series ?? [];
  const values = series.map((point) => point.value);

  const total = values.reduce((sum, value) => sum + value, 0);
  const half = Math.floor(values.length / 2);
  const recentHalf = values.slice(half).reduce((sum, value) => sum + value, 0);
  const priorHalf = values.slice(0, half).reduce((sum, value) => sum + value, 0);
  const trendPct = priorHalf === 0 ? 0 : Math.round(((recentHalf - priorHalf) / priorHalf) * 100);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1 flex items-start justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <TrendBadge delta={trendPct} />
      </div>
      <div className="mb-1 shrink-0 text-xl leading-none font-bold text-foreground">
        {total} <span className="text-[11px] font-normal text-muted-foreground">requests this period</span>
      </div>
      <GradientPeakChart series={series} accent="#dc2626" valueSuffix="requests" />
    </div>
  );
}

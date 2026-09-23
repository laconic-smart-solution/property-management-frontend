import type { OccupancyTrendData } from "../mock/mockData";
import { PlainTraceChart } from "./PlainTraceChart";
import { TrendBadge } from "./TrendBadge";
import { WidgetLabel } from "./WidgetLabel";

export default function OccupancyTrendChart({ label, data }: { label: string; data: OccupancyTrendData }) {
  const series = data.series ?? [];
  const values = series.map((point) => point.value);

  const latest = values[values.length - 1] ?? 0;
  const prior = values[values.length - 2];
  const deltaPts = prior != null ? Math.round(latest - prior) : 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1 flex items-start justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <TrendBadge delta={deltaPts} suffix="pt" />
      </div>
      <div className="mb-1 shrink-0 text-xl leading-none font-bold text-foreground">
        {latest}% <span className="text-[11px] font-normal text-muted-foreground">this month</span>
      </div>
      <PlainTraceChart series={series} accent="#78716c" formatValue={(v) => `${v}%`} />
    </div>
  );
}

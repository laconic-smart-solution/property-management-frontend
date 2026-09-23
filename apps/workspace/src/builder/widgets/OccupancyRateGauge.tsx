import type { OccupancyRateData } from "../mock/mockData";
import { TrendBadge } from "./TrendBadge";
import { WidgetLabel } from "./WidgetLabel";

export default function OccupancyRateGauge({ label, data }: { label: string; data: OccupancyRateData }) {
  const rate = Math.max(0, Math.min(100, data.rate ?? 0));
  const gradient = `conic-gradient(#e7ae59 ${rate}%, #e7e5e4 ${rate}% 100%)`;

  const deltaPts = Math.round(rate - (data.priorRate ?? rate));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1 flex items-start justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <TrendBadge delta={deltaPts} suffix="pt" />
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="flex w-full max-w-xs items-center gap-4">
          <div className="flex shrink-0 flex-col items-center gap-1">
            <div className="flex size-20 items-center justify-center rounded-full" style={{ background: gradient }}>
              <div className="flex size-14 flex-col items-center justify-center rounded-full bg-card">
                <span className="text-[15px] leading-none font-bold text-foreground">{rate}%</span>
              </div>
            </div>
            <span className="text-[10px] text-muted-foreground">
              {data.occupied}/{data.total} units
            </span>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            {(data.byBuilding ?? []).map((item) => (
              <div key={item.building}>
                <div className="mb-0.5 flex items-center justify-between text-[10px]">
                  <span className="truncate text-foreground">{item.building}</span>
                  <span className="font-semibold text-muted-foreground">{item.rate}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${item.rate}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

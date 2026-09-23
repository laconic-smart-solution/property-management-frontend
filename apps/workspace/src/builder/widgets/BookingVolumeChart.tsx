import { useState } from "react";
import { BOOKING_VOLUME_BY_PERIOD, type BookingVolumeData } from "../mock/mockData";
import { customDailySeries, defaultCustomRange, type RangeFilter } from "../lib/dateRangeFilter";
import { CustomRangeInputs, RangeSelect } from "./DateRangeFilterControl";
import { GradientPeakChart } from "./GradientPeakChart";
import { TrendBadge } from "./TrendBadge";
import { WidgetLabel } from "./WidgetLabel";

export default function BookingVolumeChart({ label, data }: { label: string; data: BookingVolumeData }) {
  const [range, setRange] = useState<RangeFilter>("weekly");
  const [customRange, setCustomRange] = useState(defaultCustomRange);

  const series =
    range === "weekly"
      ? (data.series ?? BOOKING_VOLUME_BY_PERIOD.weekly)
      : range === "custom"
        ? customDailySeries(customRange.from, customRange.to, 2, 9) // 2-9 bookings/day, same spread as the weekly mock
        : BOOKING_VOLUME_BY_PERIOD[range];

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
        <RangeSelect value={range} onChange={setRange} />
      </div>
      {range === "custom" ? <CustomRangeInputs value={customRange} onChange={setCustomRange} /> : null}
      <div className="mb-1 flex shrink-0 items-center justify-between gap-2">
        <div className="text-xl leading-none font-bold text-foreground">
          {total} <span className="text-[11px] font-normal text-muted-foreground">bookings this period</span>
        </div>
        <TrendBadge delta={trendPct} />
      </div>
      <GradientPeakChart series={series} valueSuffix="bookings" />
    </div>
  );
}

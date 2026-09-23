import { useState } from "react";
import { REVENUE_TREND_BY_PERIOD, type RevenueTrendData } from "../mock/mockData";
import { customDailySeries, defaultCustomRange, type RangeFilter } from "../lib/dateRangeFilter";
import { CustomRangeInputs, RangeSelect } from "./DateRangeFilterControl";
import { PlainTraceChart } from "./PlainTraceChart";
import { TrendBadge } from "./TrendBadge";
import { WidgetLabel } from "./WidgetLabel";

const compactTHB = new Intl.NumberFormat(undefined, { notation: "compact", maximumFractionDigits: 2 });

function formatTHB(value: number, compact = true): string {
  return `฿${compact ? compactTHB.format(value) : value.toLocaleString()}`;
}

const PERIOD_NOUN: Record<RangeFilter, string> = {
  weekly: "this day",
  monthly: "this week",
  yearly: "this month",
  custom: "this day",
};

export default function RevenueTrendChart({ label, data }: { label: string; data: RevenueTrendData }) {
  const [range, setRange] = useState<RangeFilter>("yearly");
  const [customRange, setCustomRange] = useState(defaultCustomRange);

  const series =
    range === "yearly"
      ? (data.series ?? REVENUE_TREND_BY_PERIOD.yearly)
      : range === "custom"
        ? customDailySeries(customRange.from, customRange.to, 50000, 300000) // ฿50k-300k/day
        : REVENUE_TREND_BY_PERIOD[range];

  const values = series.map((point) => point.value);
  const latest = values[values.length - 1] ?? 0;
  const prior = values[values.length - 2];
  const trendPct = prior ? Math.round(((latest - prior) / prior) * 100) : 0;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-1 flex items-start justify-between gap-2">
        <WidgetLabel>{label}</WidgetLabel>
        <RangeSelect value={range} onChange={setRange} />
      </div>
      {range === "custom" ? <CustomRangeInputs value={customRange} onChange={setCustomRange} /> : null}
      <div className="mb-1 flex shrink-0 items-center justify-between gap-2">
        <div className="text-xl leading-none font-bold text-foreground">
          {formatTHB(latest, false)}{" "}
          <span className="text-[11px] font-normal text-muted-foreground">{PERIOD_NOUN[range]}</span>
        </div>
        <TrendBadge delta={trendPct} />
      </div>
      <PlainTraceChart series={series} formatValue={(v) => formatTHB(v)} formatTick={(v) => formatTHB(v)} />
    </div>
  );
}

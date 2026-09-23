import { TrendingDown, TrendingUp } from "lucide-react";

// Shared by every widget with a period-over-period delta badge (Booking
// Volume, Revenue Trend, Renewal Rate, Request Trend, Occupancy Rate/Trend,
// ...) — up is always good/green here, since every metric using this badge
// is one where more is better. A metric where up is bad would need its own.
export function TrendBadge({ delta, suffix = "%" }: { delta: number; suffix?: string }) {
  const isUp = delta >= 0;
  return (
    <div
      className="flex shrink-0 items-center gap-0.5 text-[11px] font-semibold"
      style={{ color: isUp ? "#0ca30c" : "#d03b3b" }}
    >
      {isUp ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
      {Math.abs(delta)}
      {suffix}
    </div>
  );
}

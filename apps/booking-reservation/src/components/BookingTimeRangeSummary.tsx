import { cn } from "@repo/ui";
import { ArrowRight, Clock } from "lucide-react";
import { useMemo } from "react";
import { resolveBookingSlotsTimeWindow } from "../shared/lib/customer-booking-slot-range";

export type BookingTimeRangeSummaryProps = {
  slots: string[];
  /** Unit minimum slot length in minutes (from `minimumReservationTimeHours`). */
  slotMinutes?: number | null;
  className?: string;
};

function formatDurationMinutes(startHm: string, endHm: string): string | null {
  const match = (hm: string) => {
    const m = hm.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = Number(m[1]);
    const min = Number(m[2]);
    if (!Number.isFinite(h) || !Number.isFinite(min)) return null;
    return h * 60 + min;
  };
  const start = match(startHm);
  const end = match(endHm);
  if (start == null || end == null || end <= start) return null;
  const total = end - start;
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

export function BookingTimeRangeSummary({
  slots,
  slotMinutes,
  className,
}: BookingTimeRangeSummaryProps) {
  const range = useMemo(() => {
    if (slots.length === 0) return null;
    const window = resolveBookingSlotsTimeWindow(slots, slotMinutes);
    if (!window) return null;
    return { start: window.start, end: window.end };
  }, [slots, slotMinutes]);

  if (!range) {
    return (
      <div className={cn("text-sm text-stone-500", className)} role="status">
        No time range recorded
      </div>
    );
  }

  const duration = formatDurationMinutes(range.start, range.end);

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border border-stone-200 bg-gradient-to-br from-stone-50 to-white p-3 sm:flex-row sm:items-center sm:gap-4",
        className,
      )}
      aria-label={`Booking time ${range.start} to ${range.end}`}
    >
      <div className="flex items-center gap-2 text-stone-600">
        <Clock className="size-4 shrink-0 text-primary" aria-hidden />
        <span className="text-xs font-semibold uppercase tracking-wide text-stone-500">
          Booking time
        </span>
        {duration ? (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
            {duration}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
        <TimeChip label="Start" value={range.start} />
        <ArrowRight className="size-4 shrink-0 text-stone-400" aria-hidden />
        <TimeChip label="End" value={range.end} />
      </div>
    </div>
  );
}

function TimeChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex min-w-[5.5rem] flex-col rounded-md border border-stone-200 bg-white px-3 py-2 shadow-sm">
      <span className="text-[10px] font-medium uppercase tracking-wide text-stone-500">
        {label}
      </span>
      <span className="text-lg font-semibold tabular-nums leading-tight text-stone-900">
        {value}
      </span>
    </div>
  );
}

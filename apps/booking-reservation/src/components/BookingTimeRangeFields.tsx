import { Label, cn } from "@repo/ui";
import { Clock } from "lucide-react";

export type BookingTimeRangeFieldsProps = {
  startTime: string;
  endTime: string;
  onStartChange: (value: string) => void;
  onEndChange: (value: string) => void;
  stepMinutes: number;
  disabled?: boolean;
  startId?: string;
  endId?: string;
};

function normalizeTimeInput(raw: string): string {
  if (!raw) return "";
  return raw.length >= 5 ? raw.slice(0, 5) : raw;
}

const inputClassName = cn(
  "h-11 w-full min-w-0 rounded-lg border border-stone-200 bg-white py-2 pl-9 pr-2 text-sm font-medium tabular-nums text-stone-900 shadow-sm outline-none transition-[border-color,box-shadow]",
  "focus-visible:border-amber-600/50 focus-visible:ring-2 focus-visible:ring-amber-500/20",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

/** Native time pickers + layout aligned with customer-app explore booking (SpaceDetailPage). */
export function BookingTimeRangeFields({
  startTime,
  endTime,
  onStartChange,
  onEndChange,
  stepMinutes,
  disabled = false,
  startId = "book-time-start",
  endId = "book-time-end",
}: BookingTimeRangeFieldsProps) {
  const timeStepSeconds = Math.max(60, Math.round(stepMinutes) * 60);

  return (
    <div>
      <Label className="text-xs text-stone-500">Time range</Label>
      <div className="mt-1.5 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div className="relative min-w-0">
          <Clock className="pointer-events-none absolute left-3 top-1/2 z-10 size-3.5 -translate-y-1/2 text-stone-400" />
          <input
            id={startId}
            type="time"
            step={timeStepSeconds}
            value={startTime}
            disabled={disabled}
            onChange={(e) => onStartChange(normalizeTimeInput(e.target.value))}
            className={inputClassName}
            aria-label="Start time"
          />
        </div>

        <span className="shrink-0 text-sm text-stone-500" aria-hidden>
          →
        </span>

        <div className="relative min-w-0">
          <Clock className="pointer-events-none absolute left-3 top-1/2 z-10 size-3.5 -translate-y-1/2 text-stone-400" />
          <input
            id={endId}
            type="time"
            step={timeStepSeconds}
            value={endTime}
            disabled={disabled}
            onChange={(e) => onEndChange(normalizeTimeInput(e.target.value))}
            className={inputClassName}
            aria-label="End time"
          />
        </div>
      </div>
    </div>
  );
}

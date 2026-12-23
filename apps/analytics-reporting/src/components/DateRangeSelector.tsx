import { CalendarDays, GitCompareArrows } from "lucide-react";
import { DATE_PRESETS } from "../shared/lib/analytics.constants";
import { cn } from "@repo/ui";

type DateRangeSelectorProps = {
  activePreset: string;
  startDate: string;
  endDate: string;
  compareMode: boolean;
  onPresetChange: (preset: string) => void;
  onStartDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onToggleCompare: () => void;
};

export function DateRangeSelector(props: DateRangeSelectorProps) {
  const {
    activePreset,
    startDate,
    endDate,
    compareMode,
    onPresetChange,
    onStartDateChange,
    onEndDateChange,
    onToggleCompare,
  } = props;

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-stone-200 bg-white p-1.5">
      {DATE_PRESETS.map((preset) => (
        <button
          key={preset}
          onClick={() => onPresetChange(preset)}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
            activePreset === preset
              ? "bg-stone-900 text-white dark:bg-primary dark:text-primary-foreground"
              : "text-stone-600 hover:bg-stone-100",
          )}
        >
          {preset}
        </button>
      ))}

      <div className="h-6 w-px bg-stone-200" />

      <div className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2 py-1">
        <CalendarDays className="size-3.5 text-stone-400" />
        <input
          type="date"
          value={startDate}
          onChange={(event) => onStartDateChange(event.target.value)}
          className="border-none bg-transparent text-xs text-stone-600 outline-none"
        />
        <span className="text-stone-300">→</span>
        <input
          type="date"
          value={endDate}
          onChange={(event) => onEndDateChange(event.target.value)}
          className="border-none bg-transparent text-xs text-stone-600 outline-none"
        />
      </div>

      <div className="h-6 w-px bg-stone-200" />

      <button
        onClick={onToggleCompare}
        className={cn(
          "flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors",
          compareMode
            ? "bg-[#FDF6EB] text-[#8B6520]"
            : "text-stone-500 hover:bg-stone-100",
        )}
      >
        <GitCompareArrows className="size-3.5" />
        Compare {compareMode && "vs previous period"}
      </button>
    </div>
  );
}

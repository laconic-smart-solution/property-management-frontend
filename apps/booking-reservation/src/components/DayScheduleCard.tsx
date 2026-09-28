import { Label, Input } from "@repo/ui";
import { Calendar, Clock, Building2 } from "lucide-react";
import { PrtyUnitMultiSelect, type SelectedUnitItem } from "./PrtyUnitMultiSelect";

export interface DayScheduleItem {
  date: string; // "YYYY-MM-DD"
  startTime: string; // "09:00"
  endTime: string; // "17:00"
  selectedUnits: SelectedUnitItem[];
}

export interface DayScheduleCardProps {
  dayIndex: number;
  schedule: DayScheduleItem;
  onChange: (updated: DayScheduleItem) => void;
  disabled?: boolean;
}

export function formatDayHeader(dateStr: string, index: number): string {
  if (!dateStr) return `Day ${index + 1}`;
  try {
    const d = new Date(dateStr + "T00:00:00");
    const formatted = d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `Day ${index + 1} — ${formatted}`;
  } catch {
    return `Day ${index + 1} (${dateStr})`;
  }
}

export function DayScheduleCard({
  dayIndex,
  schedule,
  onChange,
  disabled = false,
}: DayScheduleCardProps) {
  return (
    <div className="relative rounded-xl border border-border bg-card p-4 shadow-2xs space-y-3 transition-all hover:border-border/80 focus-within:z-30">
      <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
        <div className="flex items-center gap-2 font-semibold text-foreground text-sm">
          <Calendar className="h-4 w-4 text-primary" />
          <span>{formatDayHeader(schedule.date, dayIndex)}</span>
        </div>
        <span className="text-xs text-muted-foreground font-mono bg-muted/60 px-2.5 py-0.5 rounded-full border border-border">
          {schedule.selectedUnits.length} unit(s)
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="text-xs text-stone-600 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-stone-400" />
            Start time
          </Label>
          <Input
            type="time"
            value={schedule.startTime}
            disabled={disabled}
            onChange={(e) => onChange({ ...schedule, startTime: e.target.value })}
            className="h-9 text-sm bg-white"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs text-stone-600 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-stone-400" />
            End time
          </Label>
          <Input
            type="time"
            value={schedule.endTime}
            disabled={disabled}
            onChange={(e) => onChange({ ...schedule, endTime: e.target.value })}
            className="h-9 text-sm bg-white"
          />
        </div>
      </div>

      <div className="space-y-1.5 pt-1">
        <Label className="text-xs text-stone-600 flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-stone-400" />
          Units for this day
        </Label>
        <PrtyUnitMultiSelect
          selectedUnits={schedule.selectedUnits}
          onChange={(units) => onChange({ ...schedule, selectedUnits: units })}
          disabled={disabled}
          placeholder="Choose units for this day..."
        />
      </div>
    </div>
  );
}

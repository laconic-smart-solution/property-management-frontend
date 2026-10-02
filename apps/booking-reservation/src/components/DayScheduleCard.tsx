import { Label, Input, Button } from "@repo/ui";
import { Calendar, Clock, Building2, Sparkles } from "lucide-react";
import { PrtyUnitMultiSelect, type SelectedUnitItem } from "./PrtyUnitMultiSelect";
import { UnitScheduleList } from "./UnitScheduleList";

export interface DayScheduleItem {
  date: string; // "YYYY-MM-DD"
  startTime: string; // "09:00" - Day base start time
  endTime: string; // "17:00" - Day base end time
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
  const handleStartTimeChange = (val: string) => {
    onChange({
      ...schedule,
      startTime: val,
    });
  };

  const handleEndTimeChange = (val: string) => {
    onChange({
      ...schedule,
      endTime: val,
    });
  };

  const handleApplyTimeToAllUnits = () => {
    onChange({
      ...schedule,
      selectedUnits: schedule.selectedUnits.map((u) => ({
        ...u,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
      })),
    });
  };

  const handleUnitsChange = (units: SelectedUnitItem[]) => {
    onChange({
      ...schedule,
      selectedUnits: units.map((u) => ({
        ...u,
        startTime: u.startTime || schedule.startTime,
        endTime: u.endTime || schedule.endTime,
      })),
    });
  };

  return (
    <div className="relative rounded-xl border border-border bg-card p-4 shadow-2xs space-y-4 transition-all hover:border-border/80 focus-within:z-30">
      {/* Day Header */}
      <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
        <div className="flex items-center gap-2 font-semibold text-foreground text-sm">
          <Calendar className="h-4 w-4 text-primary" />
          <span>{formatDayHeader(schedule.date, dayIndex)}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground font-mono bg-muted/60 px-2.5 py-0.5 rounded-full border border-border">
            {schedule.selectedUnits.length} unit(s)
          </span>
        </div>
      </div>

      {/* Day Base / Default Time Row */}
      <div className="rounded-lg border border-border/60 bg-muted/20 p-3 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            Day Default Time (Applied to new units)
          </span>
          {schedule.selectedUnits.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={disabled}
              onClick={handleApplyTimeToAllUnits}
              className="h-6 px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
            >
              <Sparkles className="h-3 w-3 text-amber-500" />
              <span>Apply to all {schedule.selectedUnits.length} units</span>
            </Button>
          )}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">Start time</Label>
            <Input
              type="time"
              value={schedule.startTime}
              disabled={disabled}
              onChange={(e) => handleStartTimeChange(e.target.value)}
              className="h-8.5 text-xs bg-background"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px] text-muted-foreground">End time</Label>
            <Input
              type="time"
              value={schedule.endTime}
              disabled={disabled}
              onChange={(e) => handleEndTimeChange(e.target.value)}
              className="h-8.5 text-xs bg-background"
            />
          </div>
        </div>
      </div>

      {/* Units Selector for this day */}
      <div className="space-y-1.5">
        <Label className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-muted-foreground" />
          Units for this day
        </Label>
        <PrtyUnitMultiSelect
          selectedUnits={schedule.selectedUnits}
          onChange={handleUnitsChange}
          disabled={disabled}
          defaultStartTime={schedule.startTime}
          defaultEndTime={schedule.endTime}
          showChips={false}
          placeholder="Choose units for this day..."
        />
      </div>

      {/* Individual Unit Schedules list */}
      {schedule.selectedUnits.length > 0 && (
        <UnitScheduleList
          units={schedule.selectedUnits}
          defaultStartTime={schedule.startTime}
          defaultEndTime={schedule.endTime}
          onChange={handleUnitsChange}
          disabled={disabled}
          title={`Day ${dayIndex + 1} Unit Slots & Times`}
        />
      )}
    </div>
  );
}

import { Label, Input, Button } from "@repo/ui";
import { Calendar, Clock, Building2, Sparkles, Users } from "lucide-react";
import { useMemo } from "react";
import { PrtyUnitMultiSelect, resolveUnitCapacity, type SelectedUnitItem } from "./PrtyUnitMultiSelect";
import { UnitScheduleList } from "./UnitScheduleList";
import type { ExistingBookingSlot } from "../lib/booking-availability.utils";

import type { DayPassPackageDto } from "@repo/property-management/src/shared/types/prty-api.types";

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
  existingSlots?: ExistingBookingSlot[];
  disabled?: boolean;
  dayPassPackages?: DayPassPackageDto[];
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
  existingSlots = [],
  disabled = false,
  dayPassPackages,
}: DayScheduleCardProps) {
  const totalCapacity = useMemo(() => {
    return schedule.selectedUnits.reduce((sum, u) => {
      return sum + resolveUnitCapacity(u);
    }, 0);
  }, [schedule.selectedUnits]);

  const handleUnitsChange = (units: SelectedUnitItem[]) => {
    const dayPassUnit = units.find((u) => u.isDayPass || u.code === "23-000");
    onChange({
      ...schedule,
      startTime: dayPassUnit?.startTime || schedule.startTime,
      endTime: dayPassUnit?.endTime || schedule.endTime,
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
          <span className="text-xs font-semibold bg-primary/10 text-primary px-2.5 py-0.5 rounded-full border border-primary/20 flex items-center gap-1.5 shadow-2xs">
            <Users className="h-3.5 w-3.5" />
            <span>Total capacity: {totalCapacity} person{totalCapacity === 1 ? "" : "s"}</span>
          </span>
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
          scheduleDate={schedule.date}
          existingSlots={existingSlots}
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
          scheduleDate={schedule.date}
          existingSlots={existingSlots}
          defaultStartTime={schedule.startTime}
          defaultEndTime={schedule.endTime}
          dayPassPackages={dayPassPackages}
          onChange={handleUnitsChange}
          disabled={disabled}
          title={`Day ${dayIndex + 1} Unit Slots & Times`}
        />
      )}
    </div>
  );
}

import { Input, Label } from "@repo/ui";
import { Building2, Calendar, Clock } from "lucide-react";
import { ExploreUnitMultiSelect } from "@customer-app/features/booking/components/ExploreUnitMultiSelect";
import {
  formatLongDate,
  type MultiBookingDaySchedule,
} from "@customer-app/features/booking/lib/multi-booking";

export function MultiBookingDayCard({
  dayIndex,
  schedule,
  onChange,
  disabled,
}: {
  dayIndex: number;
  schedule: MultiBookingDaySchedule;
  onChange: (updated: MultiBookingDaySchedule) => void;
  disabled?: boolean;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Calendar className="size-4 text-primary" />
          <span>
            Day {dayIndex + 1} — {formatLongDate(schedule.date)}
          </span>
        </div>
        <span className="rounded-full border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-xs text-muted-foreground">
          {schedule.selectedUnits.length} space
          {schedule.selectedUnits.length === 1 ? "" : "s"}
        </span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5" />
            Start time
          </Label>
          <Input
            type="time"
            value={schedule.startTime}
            disabled={disabled}
            onChange={(e) => onChange({ ...schedule, startTime: e.target.value })}
            className="h-9 bg-background text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="size-3.5" />
            End time
          </Label>
          <Input
            type="time"
            value={schedule.endTime}
            disabled={disabled}
            onChange={(e) => onChange({ ...schedule, endTime: e.target.value })}
            className="h-9 bg-background text-sm"
          />
        </div>
      </div>
      <div className="space-y-1.5 pt-1">
        <Label className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Building2 className="size-3.5" />
          Spaces for this day
        </Label>
        <ExploreUnitMultiSelect
          selectedUnits={schedule.selectedUnits}
          onChange={(units) => onChange({ ...schedule, selectedUnits: units })}
          disabled={disabled}
          placeholder="Choose spaces for this day…"
        />
      </div>
    </div>
  );
}

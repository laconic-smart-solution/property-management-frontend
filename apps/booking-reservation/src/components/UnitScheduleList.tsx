import { Button, Input, cn } from "@repo/ui";
import { Clock, Building2, Trash2, RotateCcw, Sparkles } from "lucide-react";
import type { SelectedUnitItem } from "./PrtyUnitMultiSelect";

export interface UnitScheduleListProps {
  units: SelectedUnitItem[];
  defaultStartTime?: string;
  defaultEndTime?: string;
  onChange: (updatedUnits: SelectedUnitItem[]) => void;
  disabled?: boolean;
  title?: string;
  className?: string;
}

export function computeSlotDuration(start?: string, end?: string): string {
  if (!start || !end) return "";
  const [sH, sM] = start.split(":").map(Number);
  const [eH, eM] = end.split(":").map(Number);
  if (sH == null || isNaN(sH) || sM == null || isNaN(sM) || eH == null || isNaN(eH) || eM == null || isNaN(eM)) {
    return "";
  }
  const diffMinutes = eH * 60 + eM - (sH * 60 + sM);
  if (diffMinutes <= 0) return "Invalid";
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours} hr${hours > 1 ? "s" : ""}`;
  return `${mins} min${mins > 1 ? "s" : ""}`;
}

export function UnitScheduleList({
  units,
  defaultStartTime = "09:00",
  defaultEndTime = "17:00",
  onChange,
  disabled = false,
  title = "Units & Individual Time Slots",
  className,
}: UnitScheduleListProps) {
  if (units.length === 0) {
    return null;
  }

  const handleUpdateTime = (id: number, field: "startTime" | "endTime", value: string) => {
    onChange(
      units.map((u) => {
        if (u.id === id) {
          return {
            ...u,
            [field]: value,
          };
        }
        return u;
      })
    );
  };

  const handleResetUnitTime = (id: number) => {
    onChange(
      units.map((u) => {
        if (u.id === id) {
          return {
            ...u,
            startTime: defaultStartTime,
            endTime: defaultEndTime,
          };
        }
        return u;
      })
    );
  };

  const handleApplyBaseToAll = () => {
    onChange(
      units.map((u) => ({
        ...u,
        startTime: defaultStartTime,
        endTime: defaultEndTime,
      }))
    );
  };

  const handleRemoveUnit = (id: number) => {
    onChange(units.filter((u) => u.id !== id));
  };

  return (
    <div className={cn("space-y-2.5 rounded-lg border border-border/80 bg-muted/20 p-3.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider">
            {title} ({units.length})
          </span>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled}
          onClick={handleApplyBaseToAll}
          className="h-6 px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground flex items-center gap-1"
          title={`Set all units on this schedule to ${defaultStartTime} – ${defaultEndTime}`}
        >
          <Sparkles className="h-3 w-3 text-amber-500" />
          <span>Apply {defaultStartTime} – {defaultEndTime} to all</span>
        </Button>
      </div>

      <div className="space-y-2">
        {units.map((unit, idx) => {
          const uStart = unit.startTime || defaultStartTime;
          const uEnd = unit.endTime || defaultEndTime;
          const duration = computeSlotDuration(uStart, uEnd);
          const isCustom = uStart !== defaultStartTime || uEnd !== defaultEndTime;

          return (
            <div
              key={unit.id}
              className={cn(
                "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-border bg-card p-2.5 transition-all shadow-2xs hover:border-border/80",
                isCustom && "ring-1 ring-primary/20 bg-primary/5"
              )}
            >
              {/* Left: Unit Identity */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[10px] font-bold text-muted-foreground">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-foreground truncate">
                      {unit.name || `Unit #${unit.id}`}
                    </span>
                    {unit.code && (
                      <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-muted/60 text-muted-foreground border border-border">
                        {unit.code}
                      </span>
                    )}
                    {isCustom && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                        Custom time
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Individual Time Slot Controls */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="flex items-center gap-1.5 bg-background border border-border rounded-md px-2 py-1 shadow-2xs">
                  <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <Input
                    type="time"
                    value={uStart}
                    disabled={disabled}
                    onChange={(e) => handleUpdateTime(unit.id, "startTime", e.target.value)}
                    className="h-6 w-20 border-0 p-0 text-xs text-foreground font-mono focus-visible:ring-0 shadow-none bg-transparent"
                    aria-label={`Start time for ${unit.name}`}
                  />
                  <span className="text-xs text-muted-foreground font-semibold px-0.5">→</span>
                  <Input
                    type="time"
                    value={uEnd}
                    disabled={disabled}
                    onChange={(e) => handleUpdateTime(unit.id, "endTime", e.target.value)}
                    className="h-6 w-20 border-0 p-0 text-xs text-foreground font-mono focus-visible:ring-0 shadow-none bg-transparent"
                    aria-label={`End time for ${unit.name}`}
                  />
                </div>

                {duration && (
                  <span
                    className={cn(
                      "text-[10px] font-medium font-mono px-2 py-1 rounded border",
                      duration === "Invalid"
                        ? "bg-rose-500/10 text-rose-600 border-rose-500/30 font-bold"
                        : "bg-muted/60 text-muted-foreground border-border"
                    )}
                  >
                    {duration}
                  </span>
                )}

                {isCustom && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={disabled}
                    onClick={() => handleResetUnitTime(unit.id)}
                    className="size-7 text-muted-foreground hover:text-foreground"
                    title={`Reset time to day default (${defaultStartTime} – ${defaultEndTime})`}
                  >
                    <RotateCcw className="size-3" />
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={disabled}
                  onClick={() => handleRemoveUnit(unit.id)}
                  className="size-7 text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10"
                  title="Remove this unit"
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

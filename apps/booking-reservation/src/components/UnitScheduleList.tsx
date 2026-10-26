import { Button, cn } from "@repo/ui";
import { Clock, Building2, Trash2, RotateCcw, Sparkles, Users, Tag, AlertTriangle } from "lucide-react";
import { resolveUnitCapacity, resolveUnitHourlyRate, resolveUnitPricePerDay, type SelectedUnitItem } from "./PrtyUnitMultiSelect";
import {
  findSlotConflict,
  getUnitBookedSlotsForDate,
  type ExistingBookingSlot,
} from "../lib/booking-availability.utils";
import { CustomTimePicker } from "./CustomTimePicker";
import { DEFAULT_DAY_PASS_PACKAGES } from "../shared/api/day-pass-api";
import type { DayPassPackageDto } from "@repo/property-management/src/shared/types/prty-api.types";

export interface UnitScheduleListProps {
  units: SelectedUnitItem[];
  scheduleDate?: string;
  existingSlots?: ExistingBookingSlot[];
  defaultStartTime?: string;
  defaultEndTime?: string;
  dayPassPackages?: DayPassPackageDto[];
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
  scheduleDate,
  existingSlots = [],
  defaultStartTime = "09:00",
  defaultEndTime = "17:00",
  dayPassPackages,
  onChange,
  disabled = false,
  title = "Units & Individual Time Slots",
  className,
}: UnitScheduleListProps) {
  if (units.length === 0) {
    return null;
  }

  const packages = dayPassPackages && dayPassPackages.length > 0
    ? dayPassPackages
    : DEFAULT_DAY_PASS_PACKAGES;

  const isAllDayPass = units.every((u) => Boolean(u.isDayPass || u.code === "23-000"));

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

        {!isAllDayPass && (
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
        )}
      </div>

      <div className="space-y-2">
        {units.map((unit, idx) => {
          const uStart = unit.startTime || defaultStartTime;
          const uEnd = unit.endTime || defaultEndTime;
          const duration = computeSlotDuration(uStart, uEnd);
          const isCustom = uStart !== defaultStartTime || uEnd !== defaultEndTime;
          const cap = resolveUnitCapacity(unit);
          const hourly = resolveUnitHourlyRate(unit);

          const isDayPassUnit = Boolean(unit.isDayPass || unit.code === "23-000");

          // Check if this unit has an existing booking conflict on this date (skip for day pass)
          const conflict = scheduleDate && !isDayPassUnit
            ? findSlotConflict(unit.id, scheduleDate, uStart, uEnd, existingSlots)
            : null;

          return (
            <div
              key={unit.id}
              className={cn(
                "group relative flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border bg-card p-2.5 transition-all shadow-2xs",
                conflict
                  ? "border-destructive/60 bg-destructive/5 ring-1 ring-destructive/30"
                  : isCustom
                    ? "border-primary/40 ring-1 ring-primary/20 bg-primary/5 hover:border-primary/60"
                    : "border-border hover:border-border/80"
              )}
            >
              {/* Left: Unit Identity */}
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-bold",
                    conflict
                      ? "bg-destructive/15 text-destructive font-bold"
                      : "bg-muted text-muted-foreground"
                  )}
                >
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
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.2 rounded bg-primary/10 text-primary border border-primary/20">
                      <Users className="h-3 w-3" />
                      <span>{cap} persons</span>
                    </span>
                    {isDayPassUnit ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                        <Sparkles className="h-3 w-3 text-purple-600" />
                        <span>Day Pass: ฿{(unit.dayPassPackagePrice ?? 349).toLocaleString()}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold font-mono px-1.5 py-0.2 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                        <Tag className="h-3 w-3" />
                        <span>THB {resolveUnitPricePerDay(unit).toLocaleString()}/day</span>
                      </span>
                    )}
                    {isCustom && !conflict && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30">
                        Custom time
                      </span>
                    )}
                    {conflict && (
                      <span
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-destructive/15 text-destructive border border-destructive/30 animate-pulse"
                        title={`Overlaps with existing booking ${conflict.bookingRef || ""} (${conflict.startTime}–${conflict.endTime})`}
                      >
                        <AlertTriangle className="h-3 w-3" />
                        <span>Booked ({conflict.startTime}–{conflict.endTime})</span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right: Individual Time Slot or Package Controls */}
              {isDayPassUnit ? (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-2 rounded-lg border border-purple-500/30 bg-purple-500/10 px-2.5 py-1 shadow-2xs">
                    <Sparkles className="size-3.5 text-purple-600 dark:text-purple-400" />
                    <span className="text-xs font-semibold text-purple-900 dark:text-purple-200 whitespace-nowrap">
                      Package:
                    </span>
                    <select
                      value={
                        unit.dayPassPackageId ??
                        packages.find((p) => p.price === unit.dayPassPackagePrice)?.id ??
                        packages[0]?.id ??
                        1
                      }
                      disabled={disabled}
                      onChange={(e) => {
                        const pkgId = Number(e.target.value);
                        const selectedPkg = packages.find((p) => p.id === pkgId);
                        if (!selectedPkg) return;
                        onChange(
                          units.map((u) => {
                            if (u.id === unit.id) {
                              return {
                                ...u,
                                isDayPass: true,
                                dayPassPackageId: selectedPkg.id,
                                dayPassPackageName: selectedPkg.packageName,
                                dayPassPackagePrice: selectedPkg.price,
                                startTime: selectedPkg.startTime,
                                endTime: selectedPkg.endTime,
                              };
                            }
                            return u;
                          })
                        );
                      }}
                      className="h-8 rounded-md border border-purple-500/40 bg-background px-2.5 text-xs font-bold text-foreground focus:outline-none focus:ring-1 focus:ring-purple-500 shadow-2xs cursor-pointer"
                    >
                      {packages.map((pkg) => (
                        <option key={pkg.id} value={pkg.id}>
                          {pkg.packageName} ({pkg.startTime} – {pkg.endTime}) · ฿{pkg.price.toLocaleString()}
                        </option>
                      ))}
                    </select>
                  </div>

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
              ) : (
                /* Right: Individual Time Slot Controls for standard hourly units */
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div
                    className={cn(
                      "flex items-center gap-1.5 rounded-lg p-1 transition-colors",
                      conflict
                        ? "bg-destructive/10"
                        : "bg-muted/30"
                    )}
                  >
                    <CustomTimePicker
                      value={uStart}
                      disabled={disabled}
                      bookedIntervals={scheduleDate ? getUnitBookedSlotsForDate(unit.id, scheduleDate, existingSlots) : []}
                      onChange={(val) => handleUpdateTime(unit.id, "startTime", val)}
                      isEndTime={false}
                      maxTime={uEnd}
                      ariaLabel={`Start time for ${unit.name}`}
                    />
                    <span className="text-xs text-muted-foreground font-semibold px-0.5">→</span>
                    <CustomTimePicker
                      value={uEnd}
                      disabled={disabled}
                      bookedIntervals={scheduleDate ? getUnitBookedSlotsForDate(unit.id, scheduleDate, existingSlots) : []}
                      onChange={(val) => handleUpdateTime(unit.id, "endTime", val)}
                      isEndTime={true}
                      minTime={uStart}
                      ariaLabel={`End time for ${unit.name}`}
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
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

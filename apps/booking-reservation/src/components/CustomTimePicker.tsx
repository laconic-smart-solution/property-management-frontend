import { useMemo, useState } from "react";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Input,
  cn,
} from "@repo/ui";
import {
  Clock,
  AlertTriangle,
  Check,
  Sparkles,
} from "lucide-react";
import {
  timeToMinutes,
  minutesToTime,
  type ExistingBookingSlot,
} from "../lib/booking-availability.utils";

export interface BookedInterval {
  startTime: string;
  endTime: string;
  bookingRef?: string;
  customerName?: string;
}

export interface CustomTimePickerProps {
  value?: string; // "HH:mm"
  onChange: (value: string) => void;
  minTime?: string; // "HH:mm"
  maxTime?: string; // "HH:mm"
  bookedIntervals?: BookedInterval[] | ExistingBookingSlot[];
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
  isEndTime?: boolean; // When true, validates as end time (e.g. interval ending at value)
  stepMinutes?: number; // default 30 (08:00, 08:30, ...)
  startHour?: number; // default 7
  endHour?: number; // default 23
  ariaLabel?: string;
}

export function CustomTimePicker({
  value = "09:00",
  onChange,
  minTime,
  maxTime,
  bookedIntervals = [],
  disabled = false,
  placeholder = "Select time...",
  className,
  id,
  isEndTime = false,
  stepMinutes = 30,
  startHour = 7,
  endHour = 22,
  ariaLabel,
}: CustomTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [customInput, setCustomInput] = useState(value || "09:00");

  const minMinutes = minTime ? timeToMinutes(minTime) : null;
  const maxMinutes = maxTime ? timeToMinutes(maxTime) : null;

  // Normalized booked intervals
  const normalizedBookings = useMemo(() => {
    return bookedIntervals.map((b) => ({
      start: timeToMinutes(b.startTime),
      end: timeToMinutes(b.endTime),
      bookingRef: b.bookingRef || "",
      customerName: b.customerName || "",
    }));
  }, [bookedIntervals]);

  // Check whether a specific minute value is unavailable / booked
  const isTimeBooked = (minutes: number): { isBooked: boolean; bookingRef?: string } => {
    for (const b of normalizedBookings) {
      if (isEndTime) {
        // For end time, picking a time within (b.start, b.end] conflicts
        if (minutes > b.start && minutes <= b.end) {
          return { isBooked: true, bookingRef: b.bookingRef };
        }
      } else {
        // For start time, picking a time within [b.start, b.end) conflicts
        if (minutes >= b.start && minutes < b.end) {
          return { isBooked: true, bookingRef: b.bookingRef };
        }
      }
    }
    return { isBooked: false };
  };

  // Generate standard time options
  const timeSlots = useMemo(() => {
    const slots: Array<{
      timeStr: string;
      minutes: number;
      isBooked: boolean;
      isDisabled: boolean;
      bookingRef?: string;
    }> = [];

    const totalStartMin = startHour * 60;
    const totalEndMin = endHour * 60;

    for (let m = totalStartMin; m <= totalEndMin; m += stepMinutes) {
      const timeStr = minutesToTime(m);
      const bookedInfo = isTimeBooked(m);

      let isDisabled = false;
      if (minMinutes != null && m <= minMinutes && isEndTime) {
        isDisabled = true;
      } else if (minMinutes != null && m < minMinutes && !isEndTime) {
        isDisabled = true;
      }
      if (maxMinutes != null && m > maxMinutes) {
        isDisabled = true;
      }
      if (bookedInfo.isBooked) {
        isDisabled = true;
      }

      slots.push({
        timeStr,
        minutes: m,
        isBooked: bookedInfo.isBooked,
        isDisabled,
        bookingRef: bookedInfo.bookingRef,
      });
    }

    return slots;
  }, [startHour, endHour, stepMinutes, minMinutes, maxMinutes, normalizedBookings, isEndTime]);

  // Selected value status
  const currentMinutes = timeToMinutes(value);
  const currentBookedCheck = isTimeBooked(currentMinutes);

  const handleSelectSlot = (timeStr: string, disabledSlot: boolean) => {
    if (disabledSlot) return;
    onChange(timeStr);
    setCustomInput(timeStr);
    setOpen(false);
  };

  const handleCustomApply = () => {
    if (!customInput) return;
    onChange(customInput);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel || "Choose time"}
          className={cn(
            "h-7 px-2 text-xs font-mono font-medium justify-between gap-1.5 transition-all",
            "bg-background border-border hover:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary shadow-2xs",
            currentBookedCheck.isBooked &&
              "border-destructive/60 bg-destructive/10 text-destructive font-semibold ring-1 ring-destructive/30",
            className
          )}
        >
          <div className="flex items-center gap-1.5 truncate">
            <Clock
              className={cn(
                "h-3 w-3 shrink-0",
                currentBookedCheck.isBooked ? "text-destructive" : "text-muted-foreground"
              )}
            />
            <span>{value || placeholder}</span>
          </div>

          {currentBookedCheck.isBooked && (
            <span
              className="inline-flex size-1.5 rounded-full bg-destructive shrink-0 animate-pulse"
              title="Slot currently overlaps with a booking"
            />
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-[260px] p-2.5 shadow-xl border-border bg-popover rounded-xl z-50"
        align="start"
      >
        <div className="flex items-center justify-between pb-2 border-b border-border/60">
          <div className="flex items-center gap-1.5 font-semibold text-xs text-foreground">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>{isEndTime ? "Select End Time" : "Select Start Time"}</span>
          </div>
          {minTime && isEndTime && (
            <span className="text-[10px] text-muted-foreground font-mono">
              After {minTime}
            </span>
          )}
        </div>

        {/* Scrollable Quick Time Slots */}
        <div className="max-h-[220px] overflow-y-auto pr-1 py-2 grid grid-cols-3 gap-1.5 scrollbar-thin">
          {timeSlots.map((slot) => {
            const isSelected = slot.timeStr === value;
            return (
              <button
                key={slot.timeStr}
                type="button"
                disabled={slot.isDisabled}
                onClick={() => handleSelectSlot(slot.timeStr, slot.isDisabled)}
                title={
                  slot.isBooked
                    ? `Unavailable: Already booked (${slot.bookingRef || ""})`
                    : slot.isDisabled
                      ? "Unavailable"
                      : slot.timeStr
                }
                className={cn(
                  "relative flex flex-col items-center justify-center py-1.5 px-1 rounded-md text-xs font-mono transition-all",
                  // Selected state
                  isSelected &&
                    "bg-primary text-primary-foreground font-bold shadow-xs",
                  // Available unselected
                  !isSelected &&
                    !slot.isDisabled &&
                    "bg-muted/40 hover:bg-primary/10 hover:text-primary text-foreground border border-border/50 cursor-pointer",
                  // Booked / Disabled state
                  slot.isBooked &&
                    "opacity-40 cursor-not-allowed bg-destructive/10 text-destructive line-through border border-destructive/20",
                  !slot.isBooked &&
                    slot.isDisabled &&
                    "opacity-30 cursor-not-allowed text-muted-foreground line-through bg-muted/20 border border-transparent"
                )}
              >
                <span>{slot.timeStr}</span>
                {slot.isBooked && (
                  <span className="text-[8px] font-sans font-semibold tracking-tighter uppercase not-italic no-underline">
                    Booked
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Manual Time Input & Apply */}
        <div className="pt-2 border-t border-border/60 flex items-center gap-1.5">
          <Input
            type="time"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            className="h-7 text-xs font-mono bg-background border-border"
          />
          <Button
            type="button"
            size="sm"
            onClick={handleCustomApply}
            className="h-7 px-2.5 text-xs font-semibold bg-primary text-primary-foreground shrink-0"
          >
            Set
          </Button>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-between pt-2 mt-1 border-t border-border/40 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-primary" />
            <span>Available</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="size-1.5 rounded-full bg-destructive" />
            <span>Booked / Muted</span>
          </span>
        </div>
      </PopoverContent>
    </Popover>
  );
}

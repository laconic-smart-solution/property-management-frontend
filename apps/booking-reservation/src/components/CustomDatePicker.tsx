import { useMemo, useState } from "react";
import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
  cn,
} from "@repo/ui";
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  AlertCircle,
  Clock,
} from "lucide-react";

export interface CustomDatePickerProps {
  value?: string; // "YYYY-MM-DD"
  onChange: (value: string) => void;
  minDate?: string; // "YYYY-MM-DD"
  maxDate?: string; // "YYYY-MM-DD"
  disabledDates?: string[] | ((dateIso: string) => boolean);
  bookedDates?: string[]; // Dates with active bookings (shown with subtle dot)
  fullyBookedDates?: string[]; // Dates that are 100% booked and unavailable
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  id?: string;
  ariaLabel?: string;
  variant?: "default" | "compact";
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAY_NAMES = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseIso(iso?: string): { year: number; month: number; day: number } | null {
  if (!iso) return null;
  const parts = iso.split("-").map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return { year: parts[0]!, month: parts[1]! - 1, day: parts[2]! };
}

function formatIso(year: number, month: number, day: number): string {
  const y = String(year).padStart(4, "0");
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(iso?: string): string {
  if (!iso) return "";
  const parsed = parseIso(iso);
  if (!parsed) return iso;
  try {
    const d = new Date(parsed.year, parsed.month, parsed.day);
    return d.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export function CustomDatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  disabledDates,
  bookedDates = [],
  fullyBookedDates = [],
  disabled = false,
  placeholder = "Select date...",
  className,
  id,
  ariaLabel,
  variant = "default",
}: CustomDatePickerProps) {
  const [open, setOpen] = useState(false);

  const selectedParsed = useMemo(() => parseIso(value), [value]);
  const now = new Date();
  const [viewYear, setViewYear] = useState(() => selectedParsed?.year ?? now.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => selectedParsed?.month ?? now.getMonth());

  const bookedSet = useMemo(() => new Set(bookedDates), [bookedDates]);
  const fullyBookedSet = useMemo(() => new Set(fullyBookedDates), [fullyBookedDates]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    const todayIso = formatIso(t.getFullYear(), t.getMonth(), t.getDate());
    if (!isDateDisabled(todayIso)) {
      onChange(todayIso);
      setOpen(false);
    }
  };

  const isDateDisabled = (dateIso: string): boolean => {
    if (minDate && dateIso < minDate) return true;
    if (maxDate && dateIso > maxDate) return true;
    if (fullyBookedSet.has(dateIso)) return true;
    if (typeof disabledDates === "function") {
      return disabledDates(dateIso);
    }
    if (Array.isArray(disabledDates) && disabledDates.includes(dateIso)) {
      return true;
    }
    return false;
  };

  // Generate 42-cell calendar grid
  const calendarCells = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{
      dateIso: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isSelected: boolean;
      isToday: boolean;
      isDisabled: boolean;
      isBooked: boolean;
      isFullyBooked: boolean;
    }> = [];

    const todayIso = formatIso(now.getFullYear(), now.getMonth(), now.getDate());

    // Previous month trailing days
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      const iso = formatIso(prevYear, prevMonth, d);
      cells.push({
        dateIso: iso,
        dayNumber: d,
        isCurrentMonth: false,
        isSelected: iso === value,
        isToday: iso === todayIso,
        isDisabled: isDateDisabled(iso),
        isBooked: bookedSet.has(iso),
        isFullyBooked: fullyBookedSet.has(iso),
      });
    }

    // Current month days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      const iso = formatIso(viewYear, viewMonth, d);
      cells.push({
        dateIso: iso,
        dayNumber: d,
        isCurrentMonth: true,
        isSelected: iso === value,
        isToday: iso === todayIso,
        isDisabled: isDateDisabled(iso),
        isBooked: bookedSet.has(iso),
        isFullyBooked: fullyBookedSet.has(iso),
      });
    }

    // Next month overflow
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      const iso = formatIso(nextYear, nextMonth, d);
      cells.push({
        dateIso: iso,
        dayNumber: d,
        isCurrentMonth: false,
        isSelected: iso === value,
        isToday: iso === todayIso,
        isDisabled: isDateDisabled(iso),
        isBooked: bookedSet.has(iso),
        isFullyBooked: fullyBookedSet.has(iso),
      });
    }

    return cells;
  }, [viewYear, viewMonth, value, minDate, maxDate, disabledDates, bookedSet, fullyBookedSet]);

  const handleSelectDate = (dateIso: string, disabled: boolean) => {
    if (disabled) return;
    onChange(dateIso);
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
          aria-label={ariaLabel || "Choose date"}
          className={cn(
            "w-full justify-between font-normal text-left transition-all",
            variant === "compact" ? "h-8 px-2.5 text-xs" : "h-9 px-3 text-sm",
            !value && "text-muted-foreground",
            value && "text-foreground font-medium",
            "border-input hover:border-primary/50 focus-visible:ring-1 focus-visible:ring-primary bg-background shadow-2xs",
            className
          )}
        >
          <div className="flex items-center gap-2 truncate">
            <CalendarIcon className={cn("shrink-0 text-primary", variant === "compact" ? "h-3.5 w-3.5" : "h-4 w-4")} />
            <span className="truncate">{value ? formatDisplayDate(value) : placeholder}</span>
          </div>
          {value && bookedSet.has(value) && (
            <span
              className="inline-flex size-2 rounded-full bg-amber-500 shrink-0"
              title="Has existing reservations on this date"
            />
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-[300px] p-3 shadow-xl border-border bg-popover rounded-xl z-50" align="start">
        {/* Month Header Navigation */}
        <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
          <div className="font-semibold text-sm text-foreground flex items-center gap-1.5">
            <span>{MONTH_NAMES[viewMonth]}</span>
            <span className="text-muted-foreground font-mono">{viewYear}</span>
          </div>

          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground hover:text-foreground"
              onClick={handlePrevMonth}
              aria-label="Previous month"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground hover:text-foreground"
              onClick={handleNextMonth}
              aria-label="Next month"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>

        {/* Weekday Row */}
        <div className="grid grid-cols-7 gap-1 pt-2 pb-1 text-center">
          {WEEKDAY_NAMES.map((w, i) => (
            <span
              key={w}
              className={cn(
                "text-[11px] font-medium font-mono py-0.5",
                i === 0 || i === 6 ? "text-muted-foreground/70" : "text-muted-foreground"
              )}
            >
              {w}
            </span>
          ))}
        </div>

        {/* Date Grid */}
        <div className="grid grid-cols-7 gap-1">
          {calendarCells.map((cell) => {
            return (
              <button
                key={cell.dateIso + (cell.isCurrentMonth ? "-cur" : "-other")}
                type="button"
                disabled={cell.isDisabled}
                onClick={() => handleSelectDate(cell.dateIso, cell.isDisabled)}
                title={
                  cell.isFullyBooked
                    ? "Fully booked / unavailable"
                    : cell.isBooked
                      ? "Has reservations on this date"
                      : cell.dateIso
                }
                className={cn(
                  "relative flex size-8 items-center justify-center rounded-lg text-xs font-medium transition-all",
                  // Current month vs other
                  cell.isCurrentMonth ? "text-foreground" : "text-muted-foreground/40",
                  // Selected State
                  cell.isSelected &&
                    "bg-primary text-primary-foreground font-bold shadow-xs hover:bg-primary/90",
                  // Today outline
                  cell.isToday && !cell.isSelected && "ring-1 ring-primary/60 font-semibold text-primary",
                  // Hover active
                  !cell.isSelected &&
                    !cell.isDisabled &&
                    "hover:bg-accent hover:text-accent-foreground cursor-pointer",
                  // Disabled / Muted State
                  cell.isDisabled &&
                    "opacity-30 cursor-not-allowed line-through text-muted-foreground/60 hover:bg-transparent"
                )}
              >
                <span>{cell.dayNumber}</span>

                {/* Dot for Booked dates */}
                {cell.isBooked && !cell.isSelected && !cell.isDisabled && (
                  <span className="absolute bottom-1 size-1 rounded-full bg-amber-500 shadow-2xs" />
                )}

                {/* Red cross/dot for fully booked */}
                {cell.isFullyBooked && (
                  <span className="absolute bottom-1 size-1 rounded-full bg-destructive/80" />
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-2.5 mt-2 border-t border-border/60 text-xs">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleJumpToToday}
            className="h-6 px-2 text-[11px] text-primary hover:text-primary font-medium"
          >
            Today
          </Button>

          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-amber-500" />
              <span>Booked</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-muted-foreground/40 line-through" />
              <span>Unavailable</span>
            </span>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

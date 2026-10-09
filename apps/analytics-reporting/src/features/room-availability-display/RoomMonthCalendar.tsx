import { useMemo } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide-react";
import { cn } from "@repo/ui";
import { daysInMonth, monthGrid, toIsoDate } from "./room-availability-display.utils";

const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_LABELS = [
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
const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

type Props = {
  year: number;
  month: number;
  selectedDay: number;
  markedIsoDates?: Set<string>;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  onYearMonthChange: (year: number, month: number) => void;
  onSelectDay: (day: number) => void;
};

export function RoomMonthCalendar({
  year,
  month,
  selectedDay,
  markedIsoDates,
  collapsed = false,
  onToggleCollapse,
  onYearMonthChange,
  onSelectDay,
}: Props) {
  const cells = useMemo(() => monthGrid(year, month), [year, month]);
  const today = new Date();
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const activeRowIndex = useMemo(() => {
    const idx = cells.findIndex((c) => c.inMonth && c.day === selectedDay);
    return idx >= 0 ? Math.floor(idx / 7) : 0;
  }, [cells, selectedDay]);

  const displayCells = useMemo(() => {
    if (!collapsed) return cells;
    return cells.slice(activeRowIndex * 7, activeRowIndex * 7 + 7);
  }, [collapsed, cells, activeRowIndex]);

  function goTo(nextYear: number, nextMonth: number) {
    let y = nextYear;
    let m = nextMonth;
    if (m < 0) {
      y -= 1;
      m = 11;
    } else if (m > 11) {
      y += 1;
      m = 0;
    }
    const minY = YEAR_OPTIONS[0]!;
    const maxY = YEAR_OPTIONS[YEAR_OPTIONS.length - 1]!;
    if (y < minY || y > maxY) return;
    onYearMonthChange(y, m);
  }

  return (
    <div className={cn("flex min-h-0 flex-col", !collapsed && "h-full")}>
      <div className="mb-2 flex shrink-0 items-center justify-between gap-1.5">
        <button
          type="button"
          className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          aria-label="Previous month"
          onClick={() => goTo(year, month - 1)}
        >
          <ChevronLeft className="size-4" />
        </button>
        <div className="flex min-w-0 items-center gap-1">
          <select
            value={month}
            onChange={(e) => goTo(year, Number(e.target.value))}
            className="cursor-pointer border-0 bg-transparent px-0.5 py-0.5 text-sm font-semibold text-foreground"
            aria-label="Month"
          >
            {MONTH_LABELS.map((label, i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => goTo(Number(e.target.value), month)}
            className="cursor-pointer border-0 bg-transparent px-0.5 py-0.5 text-sm font-semibold text-foreground"
            aria-label="Year"
          >
            {YEAR_OPTIONS.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
            aria-label="Next month"
            onClick={() => goTo(year, month + 1)}
          >
            <ChevronRight className="size-4" />
          </button>
          {onToggleCollapse ? (
            <button
              type="button"
              className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label={collapsed ? "Expand to month" : "Collapse to week"}
              title={collapsed ? "Expand to full month" : "Collapse to week row"}
              onClick={onToggleCollapse}
            >
              {collapsed ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-1 grid shrink-0 grid-cols-7">
        {WEEKDAY_LABELS.map((wd) => (
          <div
            key={wd}
            className="text-center text-[10px] font-semibold uppercase tracking-wide text-muted-foreground"
          >
            {wd}
          </div>
        ))}
      </div>
      <div
        className={cn(
          "gap-0.5",
          collapsed ? "grid grid-cols-7" : "grid min-h-0 flex-1 grid-cols-7 grid-rows-6",
        )}
      >
        {displayCells.map((cell, i) => {
          if (!cell.inMonth) {
            return (
              <div
                key={`blank-${i}`}
                className="flex items-center justify-center text-xs text-muted-foreground/30 opacity-40 select-none py-1"
              >
                <span>{cell.day}</span>
              </div>
            );
          }
          const iso = toIsoDate(year, month, cell.day);
          const isSelected = cell.day === selectedDay;
          const isToday = iso === todayIso;
          const marked = markedIsoDates?.has(iso) ?? false;
          const inRange = cell.day <= daysInMonth(year, month);
          if (!inRange) return <div key={`oob-${i}`} />;
          return (
            <button
              key={iso}
              type="button"
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md text-xs py-1",
                isSelected
                  ? "bg-primary text-primary-foreground font-bold shadow-xs"
                  : "text-foreground hover:bg-accent",
                isToday && !isSelected && "font-semibold ring-1 ring-primary/40",
              )}
              onClick={() => onSelectDay(cell.day)}
              aria-pressed={isSelected}
            >
              <span>{cell.day}</span>
              {marked ? (
                <span
                  className={cn(
                    "size-1 rounded-full",
                    isSelected ? "bg-primary-foreground" : "bg-primary",
                  )}
                />
              ) : (
                <span className="size-1" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

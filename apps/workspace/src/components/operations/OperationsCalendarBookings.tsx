import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  cn,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import { WORKSPACE_TILE_CLASS } from "@workspace/components/bento/bento-shared";
import { ALL_CUSTOMERS_VALUE } from "@workspace/shared/lib/workspace-customers.mock";
import {
  OPERATIONS_HOME_MOCK,
  type OperationsCalendarBooking,
} from "@workspace/shared/lib/workspace-operations-home.mock";
import { statusRoleCssVar, statusRoleForLabel } from "@workspace/shared/lib/workspace-status-color";

const WEEKDAY_LABELS = OPERATIONS_HOME_MOCK.calendar.weekdayLabels;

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

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];
const DATE_DETAIL_HEIGHT_CLASS = "h-[28rem]";

type StayRole = "Check-in" | "Check-out" | "In-house";

function pad2(value: number) {
  return String(value).padStart(2, "0");
}

function toIsoDate(year: number, monthIndex: number, day: number) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function clampDay(year: number, monthIndex: number, day: number) {
  return Math.min(day, daysInMonth(year, monthIndex));
}

function monthGrid(year: number, month: number) {
  const firstWeekday = new Date(year, month, 1).getDay();
  const lastDay = daysInMonth(year, month);
  const daysInPrev = daysInMonth(year, month - 1);
  const cells: { day: number; inMonth: boolean }[] = [];

  for (let i = firstWeekday - 1; i >= 0; i -= 1) {
    cells.push({ day: daysInPrev - i, inMonth: false });
  }
  for (let day = 1; day <= lastDay; day += 1) {
    cells.push({ day, inMonth: true });
  }
  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({ day: nextDay, inMonth: false });
    nextDay += 1;
  }
  return cells;
}

function stayRole(booking: OperationsCalendarBooking, isoDate: string): StayRole {
  if (booking.checkInDate === isoDate) return "Check-in";
  if (booking.checkOutDate === isoDate) return "Check-out";
  return "In-house";
}

function roleDotColor(role: StayRole) {
  if (role === "Check-in") return "var(--chart-1)";
  if (role === "Check-out") return "var(--chart-4)";
  return "var(--status-good)";
}

export function OperationsCalendarBookings({
  customerId,
  onViewAll,
}: {
  customerId: string;
  onViewAll?: () => void;
}) {
  const mock = OPERATIONS_HOME_MOCK;
  const [year, setYear] = useState(mock.calendar.year);
  const [month, setMonth] = useState(mock.calendar.month);
  const [selectedDay, setSelectedDay] = useState(mock.calendar.selectedDay);

  const scopedBookings = useMemo(
    () =>
      mock.calendarBookings.filter(
        (booking) => customerId === ALL_CUSTOMERS_VALUE || booking.customerId === customerId,
      ),
    [customerId, mock.calendarBookings],
  );

  const cells = useMemo(() => monthGrid(year, month), [year, month]);
  const selectedIso = toIsoDate(year, month, selectedDay);

  const selectedBookings = useMemo(
    () =>
      scopedBookings
        .filter((booking) => booking.checkInDate <= selectedIso && selectedIso <= booking.checkOutDate)
        .sort((a, b) => {
          const roleOrder: Record<StayRole, number> = {
            "Check-in": 0,
            "Check-out": 1,
            "In-house": 2,
          };
          const roleDiff = roleOrder[stayRole(a, selectedIso)] - roleOrder[stayRole(b, selectedIso)];
          if (roleDiff !== 0) return roleDiff;
          return a.checkInTime.localeCompare(b.checkInTime);
        }),
    [scopedBookings, selectedIso],
  );

  const dotsByDay = useMemo(() => {
    const prefix = `${year}-${pad2(month + 1)}-`;
    const map = new Map<number, string[]>();
    for (const booking of scopedBookings) {
      const start = booking.checkInDate.startsWith(prefix) ? Number(booking.checkInDate.slice(8)) : null;
      const end = booking.checkOutDate.startsWith(prefix) ? Number(booking.checkOutDate.slice(8)) : null;
      if (start != null) {
        const colors = map.get(start) ?? [];
        const color = roleDotColor("Check-in");
        if (!colors.includes(color)) colors.push(color);
        map.set(start, colors);
      }
      if (end != null && end !== start) {
        const colors = map.get(end) ?? [];
        const color = roleDotColor("Check-out");
        if (!colors.includes(color)) colors.push(color);
        map.set(end, colors);
      }
    }
    return map;
  }, [month, scopedBookings, year]);

  const heading = new Date(`${selectedIso}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });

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
    if (y < YEAR_OPTIONS[0] || y > YEAR_OPTIONS[YEAR_OPTIONS.length - 1]) return;
    setYear(y);
    setMonth(m);
    setSelectedDay((day) => clampDay(y, m, day));
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
      <section className={`${WORKSPACE_TILE_CLASS} flex ${DATE_DETAIL_HEIGHT_CLASS} flex-col overflow-hidden p-5`}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
            aria-label="Previous month"
            onClick={() => goTo(year, month - 1)}
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <div className="flex min-w-0 items-center justify-center gap-0.5">
            <Select value={String(month)} onValueChange={(value) => goTo(year, Number(value))}>
              <SelectTrigger
                aria-label="Month"
                className="h-8 w-auto gap-1 border-0 bg-transparent px-2 text-sm font-semibold text-stone-900 shadow-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MONTH_LABELS.map((label, index) => (
                  <SelectItem key={label} value={String(index)}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={String(year)} onValueChange={(value) => goTo(Number(value), month)}>
              <SelectTrigger
                aria-label="Year"
                className="h-8 w-auto gap-1 border-0 bg-transparent px-2 text-sm font-semibold text-stone-900 shadow-none"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEAR_OPTIONS.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <button
            type="button"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stone-100 text-stone-500 hover:bg-stone-200 hover:text-stone-800"
            aria-label="Next month"
            onClick={() => goTo(year, month + 1)}
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>

        <div className="grid grid-cols-7 text-center text-[11px] font-medium tracking-wide text-stone-400 uppercase">
          {WEEKDAY_LABELS.map((label) => (
            <div key={label} className="py-2">
              {label}
            </div>
          ))}
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
          {cells.map((cell, index) => {
            const isSelected = cell.inMonth && cell.day === selectedDay;
            const dots = cell.inMonth ? (dotsByDay.get(cell.day) ?? []) : [];
            return (
              <button
                key={`${cell.inMonth ? "in" : "out"}-${cell.day}-${index}`}
                type="button"
                disabled={!cell.inMonth}
                onClick={() => setSelectedDay(cell.day)}
                className={cn(
                  "flex flex-col items-center justify-center gap-1 rounded-lg py-1.5 text-sm",
                  cell.inMonth ? "text-stone-700 hover:bg-stone-100" : "text-stone-300",
                  isSelected && "bg-primary font-semibold text-primary-foreground hover:bg-primary",
                )}
              >
                <span className="tabular-nums">{cell.day}</span>
                <span className="flex h-1.5 min-h-1.5 items-center justify-center gap-0.5">
                  {dots.slice(0, 3).map((color, dotIndex) => (
                    <span
                      key={dotIndex}
                      className={cn("size-1.5 rounded-full", isSelected && "bg-primary-foreground")}
                      style={isSelected ? undefined : { backgroundColor: color }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <aside className={`${WORKSPACE_TILE_CLASS} flex ${DATE_DETAIL_HEIGHT_CLASS} flex-col overflow-hidden p-5`}>
        <div className="flex shrink-0 items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-stone-900">{heading}</h2>
            <p className="mt-0.5 text-[11px] text-stone-400">
              {selectedBookings.length === 0
                ? "No bookings"
                : `${selectedBookings.length} ${selectedBookings.length === 1 ? "booking" : "bookings"}`}
            </p>
          </div>
          {onViewAll ? (
            <button
              type="button"
              onClick={onViewAll}
              className="text-[11px] font-medium text-stone-500 hover:text-stone-800"
            >
              View all
            </button>
          ) : null}
        </div>

        <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
          {selectedBookings.length === 0 ? (
            <p className="text-sm text-stone-400">Nothing booked for this date.</p>
          ) : (
            <ul className="space-y-2">
              {selectedBookings.map((booking) => {
                const role = stayRole(booking, selectedIso);
                const statusRole = statusRoleForLabel(booking.status);
                const time = role === "Check-out" ? booking.checkOutTime : booking.checkInTime;
                return (
                  <li key={booking.id} className="rounded-lg bg-stone-50 px-3.5 py-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="size-1.5 shrink-0 rounded-full"
                            style={{ backgroundColor: roleDotColor(role) }}
                            aria-hidden
                          />
                          <p className="truncate text-sm font-medium text-stone-800">{booking.guest}</p>
                        </div>
                        <p className="mt-0.5 pl-3.5 text-[11px] text-stone-400">
                          {role} · Room {booking.room}
                        </p>
                      </div>
                      <span className="shrink-0 tabular-nums text-xs text-stone-500">{time}</span>
                    </div>
                    <p
                      className="mt-1.5 pl-3.5 text-[11px] font-medium"
                      style={{ color: statusRoleCssVar(statusRole) }}
                    >
                      {booking.status}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}

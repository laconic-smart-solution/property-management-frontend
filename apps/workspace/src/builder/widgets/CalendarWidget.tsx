import { useMemo, useState } from "react";
import type { CalendarBookingRole, CalendarData } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Mirrors the real Operations dashboard's check-in/out calendar
// (OperationsCalendarBookings.tsx): month/year nav, weekday header, a
// fixed 6-row month grid, color-coded dots per day, and a scrollable list
// of bookings for whichever date is selected.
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

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028];

const ROLE_DOT_COLOR: Record<CalendarBookingRole, string> = {
  "Check-in": "#0d9488",
  "Check-out": "#e7ae59",
  "In-house": "#0ca30c",
};

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function firstWeekdayOfMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex, 1).getDay();
}

export default function CalendarWidget({ label, data }: { label: string; data: CalendarData }) {
  const [year, setYear] = useState(data.year ?? 2026);
  const [month, setMonth] = useState(data.month ?? 8); // 0-indexed — default September
  const bookings = data.bookings ?? [];

  const totalDays = daysInMonth(year, month);
  const leadingBlanks = firstWeekdayOfMonth(year, month);

  const bookingsByDate = useMemo(() => {
    const map = new Map<number, typeof bookings>();
    for (const booking of bookings) {
      const list = map.get(booking.date) ?? [];
      list.push(booking);
      map.set(booking.date, list);
    }
    return map;
  }, [bookings]);

  const [selectedDate, setSelectedDate] = useState(bookings[0]?.date ?? 1);
  const selectedBookings = bookingsByDate.get(selectedDate) ?? [];

  // Fixed 6-row (42-cell) grid, same convention as the real calendar. Mock
  // bookings are just plain day numbers (not real dates), so navigating
  // months changes the grid shape but not which days have bookings.
  const cells = useMemo(() => {
    const list: Array<number | null> = [];
    for (let i = 0; i < leadingBlanks; i += 1) list.push(null);
    for (let d = 1; d <= totalDays; d += 1) list.push(d);
    while (list.length < 42) list.push(null);
    return list.slice(0, 42);
  }, [leadingBlanks, totalDays]);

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
    if (y < YEAR_OPTIONS[0]! || y > YEAR_OPTIONS[YEAR_OPTIONS.length - 1]!) return;
    setYear(y);
    setMonth(m);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <WidgetLabel>{label}</WidgetLabel>
      <div className="flex min-h-0 flex-1 gap-3.5">
        <div className="flex min-h-0 min-w-0 flex-[1.15] flex-col">
          <div className="mb-2 flex shrink-0 items-center justify-between gap-1.5">
            <button
              type="button"
              className="flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-[13px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label="Previous month"
              onClick={() => goTo(year, month - 1)}
            >
              ‹
            </button>
            <div className="flex min-w-0 items-center gap-0.5">
              <select
                value={month}
                onChange={(e) => goTo(year, Number(e.target.value))}
                className="cursor-pointer border-0 bg-transparent px-0.5 py-0.5 text-xs font-semibold text-foreground"
                aria-label="Month"
              >
                {MONTH_LABELS.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={year}
                onChange={(e) => goTo(Number(e.target.value), month)}
                className="cursor-pointer border-0 bg-transparent px-0.5 py-0.5 text-xs font-semibold text-foreground"
                aria-label="Year"
              >
                {YEAR_OPTIONS.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              className="flex size-[22px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-muted text-[13px] text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label="Next month"
              onClick={() => goTo(year, month + 1)}
            >
              ›
            </button>
          </div>

          <div className="mb-1 grid shrink-0 grid-cols-7">
            {WEEKDAY_LABELS.map((wd) => (
              <div key={wd} className="text-center text-[9px] font-semibold tracking-wide text-muted-foreground uppercase">
                {wd}
              </div>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-0.5">
            {cells.map((date, i) => {
              if (date == null) return <div key={`blank-${i}`} className="pointer-events-none" />;
              const dayBookings = bookingsByDate.get(date) ?? [];
              const isSelected = date === selectedDate;
              return (
                <button
                  key={date}
                  type="button"
                  className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md text-[10px] ${
                    isSelected ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-accent"
                  }`}
                  onClick={() => setSelectedDate(date)}
                  aria-pressed={isSelected}
                >
                  <span>{date}</span>
                  {dayBookings.length > 0 ? (
                    <span className="flex h-1 items-center justify-center gap-0.5">
                      {dayBookings.slice(0, 3).map((b, idx) => (
                        <span
                          key={idx}
                          className="size-1 rounded-full"
                          style={{ background: isSelected ? "#fff" : ROLE_DOT_COLOR[b.role] }}
                        />
                      ))}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex min-h-0 min-w-0 flex-[0.85] flex-col overflow-y-auto border-l border-border pl-3.5">
          <div className="mb-2 shrink-0">
            <div className="text-[13px] font-bold text-foreground">Day {selectedDate}</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {selectedBookings.length === 0
                ? "No bookings"
                : `${selectedBookings.length} ${selectedBookings.length === 1 ? "booking" : "bookings"}`}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            {selectedBookings.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nothing booked for this date.</p>
            ) : (
              selectedBookings.map((b, idx) => (
                <div key={idx} className="rounded-lg bg-muted px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: ROLE_DOT_COLOR[b.role] }} />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">{b.guest}</span>
                    <span className="text-[11px] text-muted-foreground">{b.time}</span>
                  </div>
                  <div className="mt-0.5 pl-3 text-[11px] text-muted-foreground">
                    {b.role} · Room {b.room}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

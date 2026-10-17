import { useEffect, useMemo, useState } from "react";
import type { CalendarBooking, CalendarData } from "../mock/mockData";
import { workspaceClient } from "../../shared/api/workspace-client";
import { WidgetLabel } from "./WidgetLabel";

// Operations dashboard Check-in / Move-in calendar:
// Facility/Space bookings (orange dot) and Long-term Rental move-ins (blue dot).
// Fetches dynamically filtered by selected month and displays check-in time for bookings,
// customer and unit for both.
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

const COLOR_BOOKING = "#f97316"; // Orange for hourly / facility bookings
const COLOR_RENTAL = "#3b82f6";  // Blue for long-term rental move-ins

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function firstWeekdayOfMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex, 1).getDay();
}

export default function CalendarWidget({ label, data }: { label: string; data: CalendarData }) {
  const now = useMemo(() => new Date(), []);
  const [year, setYear] = useState<number>(data.year ?? now.getFullYear());
  const [month, setMonth] = useState<number>(data.month ?? now.getMonth());
  const [bookings, setBookings] = useState<CalendarBooking[]>(data.bookings ?? []);

  // Sync if parent `data` changes
  useEffect(() => {
    if (data.year != null) setYear(data.year);
    if (data.month != null) setMonth(data.month);
    if (data.bookings && Array.isArray(data.bookings)) {
      setBookings(data.bookings);
    }
  }, [data.year, data.month, data.bookings]);

  // Fetch month data dynamically when year or month changes
  useEffect(() => {
    let active = true;
    workspaceClient
      .get<{ data?: { year: number; month: number; bookings: CalendarBooking[] } }>("/calendar-bookings", {
        params: { year, month: month + 1 },
      })
      .then((res) => {
        if (!active) return;
        const result = res.data?.data?.bookings ?? (res.data as any)?.bookings;
        if (Array.isArray(result)) {
          setBookings(result);
        }
      })
      .catch((_err) => {
        // Fallback: keep current bookings (e.g. mock or initial state)
      });

    return () => {
      active = false;
    };
  }, [year, month]);

  const totalDays = daysInMonth(year, month);
  const leadingBlanks = firstWeekdayOfMonth(year, month);

  const bookingsByDate = useMemo(() => {
    const map = new Map<number, CalendarBooking[]>();
    for (const booking of bookings) {
      const list = map.get(booking.date) ?? [];
      list.push(booking);
      map.set(booking.date, list);
    }
    return map;
  }, [bookings]);

  // Choose selected date: default to first date with bookings, or 1
  const [selectedDate, setSelectedDate] = useState<number>(() => {
    if (bookings.length > 0 && bookings[0]?.date) return bookings[0].date;
    return 1;
  });

  // Clamp selected date if month changes and has fewer days
  useEffect(() => {
    if (selectedDate > totalDays) {
      setSelectedDate(1);
    }
  }, [selectedDate, totalDays]);

  const selectedBookings = bookingsByDate.get(selectedDate) ?? [];

  // Fixed 6-row (42-cell) grid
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
    setSelectedDate(1);
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between">
        <WidgetLabel>{label}</WidgetLabel>
        {/* Legend for front desk */}
        <div className="mr-1 flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ backgroundColor: COLOR_BOOKING }} />
            <span>Booking</span>
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ backgroundColor: COLOR_RENTAL }} />
            <span>Rental</span>
          </span>
        </div>
      </div>

      <div className="flex min-h-0 flex-1 gap-3.5">
        <div className="flex min-h-0 min-w-0 flex-[1.15] flex-col">
          {/* Month & Year Navigation */}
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
                className="cursor-pointer border-0 bg-transparent px-0.5 py-0.5 text-xs font-semibold text-foreground focus:outline-hidden"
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
                className="cursor-pointer border-0 bg-transparent px-0.5 py-0.5 text-xs font-semibold text-foreground focus:outline-hidden"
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

          {/* Weekday headers */}
          <div className="mb-1 grid shrink-0 grid-cols-7">
            {WEEKDAY_LABELS.map((wd) => (
              <div key={wd} className="text-center text-[9px] font-semibold tracking-wide text-muted-foreground uppercase">
                {wd}
              </div>
            ))}
          </div>

          {/* 6x7 Calendar Grid */}
          <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6 gap-0.5">
            {cells.map((date, i) => {
              if (date == null) return <div key={`blank-${i}`} className="pointer-events-none" />;
              const dayBookings = bookingsByDate.get(date) ?? [];
              const isSelected = date === selectedDate;

              const hasBooking = dayBookings.some((b) => {
                const r = (b.role || "").toUpperCase();
                return r === "BOOKING" || r === "CHECK-IN" || r === "CHECK-OUT";
              });
              const hasRental = dayBookings.some((b) => {
                const r = (b.role || "").toUpperCase();
                return r === "RENTAL" || r === "IN-HOUSE";
              });

              return (
                <button
                  key={date}
                  type="button"
                  className={`flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md text-[10px] transition-colors ${
                    isSelected
                      ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                      : "text-foreground hover:bg-accent"
                  }`}
                  onClick={() => setSelectedDate(date)}
                  aria-pressed={isSelected}
                >
                  <span>{date}</span>
                  {dayBookings.length > 0 ? (
                    <span className="flex h-1.5 items-center justify-center gap-1">
                      {hasBooking && (
                        <span
                          className={`size-1.5 rounded-full ${isSelected ? "ring-1 ring-white/80" : ""}`}
                          style={{ backgroundColor: COLOR_BOOKING }}
                          title="Space / Facility Booking"
                        />
                      )}
                      {hasRental && (
                        <span
                          className={`size-1.5 rounded-full ${isSelected ? "ring-1 ring-white/80" : ""}`}
                          style={{ backgroundColor: COLOR_RENTAL }}
                          title="Rental Move-in"
                        />
                      )}
                      {!hasBooking && !hasRental && (
                        <span
                          className="size-1.5 rounded-full"
                          style={{ backgroundColor: isSelected ? "#fff" : "#94a3b8" }}
                        />
                      )}
                    </span>
                  ) : (
                    <span className="h-1.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right side list */}
        <div className="flex min-h-0 min-w-0 flex-[0.85] flex-col overflow-y-auto border-l border-border pl-3.5">
          <div className="mb-2 shrink-0">
            <div className="text-[13px] font-bold text-foreground">
              {MONTH_LABELS[month]} {selectedDate}, {year}
            </div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              {selectedBookings.length === 0
                ? "No check-ins or move-ins"
                : `${selectedBookings.length} ${selectedBookings.length === 1 ? "entry" : "entries"}`}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            {selectedBookings.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nothing scheduled for this date.</p>
            ) : (
              selectedBookings.map((b, idx) => {
                const isRental = (b.role || "").toUpperCase().includes("RENTAL") || b.role === "In-house";
                const dotColor = isRental ? COLOR_RENTAL : COLOR_BOOKING;
                const roleLabel = isRental ? "Rental Move-in" : "Booking";

                return (
                  <div key={idx} className="rounded-lg bg-muted/80 px-2.5 py-2 transition-colors hover:bg-muted">
                    <div className="flex items-center gap-1.5">
                      <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
                      <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">
                        {b.guest}
                      </span>
                      {!isRental && b.time ? (
                        <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
                          {b.time}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-0.5 flex items-center justify-between pl-3 text-[11px] text-muted-foreground">
                      <span>{roleLabel}</span>
                      <span className="truncate font-medium text-foreground/80">{b.room}</span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

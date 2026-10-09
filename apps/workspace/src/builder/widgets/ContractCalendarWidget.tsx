import { useMemo, useState } from "react";
import type { ContractCalendarData, ContractCalendarEventType } from "../mock/mockData";
import { WidgetLabel } from "./WidgetLabel";

// Same month/year-nav + 6-row grid + detail-panel convention as the real
// booking check-in/out calendar (CalendarWidget.tsx), just tracking
// contract lifecycle milestones instead of check-in/out events.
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

const EVENT_DOT_COLOR: Record<ContractCalendarEventType, string> = {
  Signing: "#6366f1",
  Expiry: "#fab219",
  Renewal: "#0ca30c",
};

function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function firstWeekdayOfMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex, 1).getDay();
}

export default function ContractCalendarWidget({ label, data }: { label: string; data: ContractCalendarData }) {
  const [year, setYear] = useState(data.year ?? 2026);
  const [month, setMonth] = useState(data.month ?? 8);
  const events = data.events ?? [];

  const totalDays = daysInMonth(year, month);
  const leadingBlanks = firstWeekdayOfMonth(year, month);

  const eventsByDate = useMemo(() => {
    const map = new Map<number, typeof events>();
    for (const event of events) {
      const list = map.get(event.date) ?? [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  }, [events]);

  const [selectedDate, setSelectedDate] = useState(events[0]?.date ?? 1);
  const selectedEvents = eventsByDate.get(selectedDate) ?? [];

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
              const dayEvents = eventsByDate.get(date) ?? [];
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
                  {dayEvents.length > 0 ? (
                    <span className="flex h-1 items-center justify-center gap-0.5">
                      {dayEvents.slice(0, 3).map((e, idx) => (
                        <span
                          key={idx}
                          className="size-1 rounded-full"
                          style={{ background: isSelected ? "#fff" : EVENT_DOT_COLOR[e.eventType] }}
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
              {selectedEvents.length === 0
                ? "No contract events"
                : `${selectedEvents.length} ${selectedEvents.length === 1 ? "event" : "events"}`}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            {selectedEvents.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nothing scheduled for this date.</p>
            ) : (
              selectedEvents.map((e, idx) => (
                <div key={idx} className="rounded-lg bg-muted px-2.5 py-2">
                  <div className="flex items-center gap-1.5">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ background: EVENT_DOT_COLOR[e.eventType] }} />
                    <span className="min-w-0 flex-1 truncate text-xs font-semibold text-foreground">{e.customer}</span>
                    <span className="text-[11px] text-muted-foreground">{e.code}</span>
                  </div>
                  <div className="mt-0.5 pl-3 text-[11px] text-muted-foreground">{e.eventType}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

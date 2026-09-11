import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileStack,
  Receipt,
  Wallet,
} from "lucide-react";
import {
  cn,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@repo/ui";
import {
  OPERATIONS_HOME_MOCK,
  type OperationsDayEvent,
  type OperationsDayEventKind,
  type OperationsKpi,
  type OperationsKpiTone,
} from "@dashboard/shared/lib/dashboard-operations-home.mock";
import { statusRoleCssVar, statusRoleForLabel } from "@dashboard/shared/lib/dashboard-status-color";

const WEEKDAY_LABELS = OPERATIONS_HOME_MOCK.calendar.weekdayLabels;

const MONTH_OPTIONS = [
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

const KIND_DOT: Record<OperationsDayEventKind, string> = {
  "check-in": "var(--chart-1)",
  "check-out": "var(--chart-4)",
  stay: "var(--status-good)",
  payment: "var(--chart-3)",
};

const KPI_ICON = {
  "active-bookings": CalendarDays,
  "active-contracts": FileStack,
  "unpaid-invoices": Receipt,
  "revenue-mtd": Wallet,
} as const;

const KPI_TONE: Record<
  OperationsKpiTone,
  { card: string; icon: string; trend: string; wave: string }
> = {
  "chart-1": {
    card: "bg-primary/15",
    icon: "text-accent-foreground",
    trend: "text-accent-foreground",
    wave: "text-primary/35",
  },
  "chart-2": {
    card: "bg-chart-2/15",
    icon: "text-chart-2",
    trend: "text-chart-2",
    wave: "text-chart-2/35",
  },
  "chart-3": {
    card: "bg-chart-3/15",
    icon: "text-chart-3",
    trend: "text-chart-3",
    wave: "text-chart-3/35",
  },
  "chart-4": {
    card: "bg-chart-4/15",
    icon: "text-chart-4",
    trend: "text-chart-4",
    wave: "text-chart-4/35",
  },
};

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

function WaveTexture({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 h-full w-full", className)}
      viewBox="0 0 320 200"
      preserveAspectRatio="none"
    >
      <path
        d="M-20 36 C 40 8, 80 64, 140 36 S 240 8, 340 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M-20 72 C 50 44, 100 100, 160 72 S 260 44, 340 76"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M-20 108 C 55 80, 110 136, 170 108 S 270 80, 340 112"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M-20 144 C 60 116, 120 172, 180 144 S 280 116, 340 148"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
      />
    </svg>
  );
}

function KpiCard({ kpi }: { kpi: OperationsKpi }) {
  const tone = KPI_TONE[kpi.tone];
  const Icon = KPI_ICON[kpi.id as keyof typeof KPI_ICON] ?? CalendarDays;
  const TrendIcon = kpi.trend === "up" ? ArrowUpRight : ArrowDownRight;

  return (
    <article
      className={cn("relative flex h-full min-h-40 overflow-hidden rounded-3xl p-5 shadow-sm", tone.card)}
    >
      <WaveTexture className={tone.wave} />
      <div className="relative flex h-full flex-col">
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
            <Icon className={cn("size-5", tone.icon)} aria-hidden />
          </span>
          <p className="text-base font-medium text-stone-800">{kpi.label}</p>
        </div>
        <p className="mt-5 text-4xl font-semibold tracking-tight text-stone-900 tabular-nums">
          {kpi.value}
        </p>
        <div className="mt-auto flex items-end justify-between pt-6 text-sm">
          <span className="text-stone-500">{kpi.period}</span>
          <span className={cn("inline-flex items-center font-medium", tone.trend)}>
            <TrendIcon className="size-4" aria-hidden />
            {kpi.trendPct}
          </span>
        </div>
      </div>
    </article>
  );
}

function SelectedDayPanel({
  isoDate,
  events,
}: {
  isoDate: string;
  events: OperationsDayEvent[];
}) {
  const heading = new Date(`${isoDate}T12:00:00`).toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
  const sorted = [...events].sort((a, b) => {
    const [ah, am] = a.time.split(":").map(Number);
    const [bh, bm] = b.time.split(":").map(Number);
    return ah * 60 + am - (bh * 60 + bm);
  });

  return (
    <aside className="flex min-h-80 flex-col rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm">
      <h2 className="text-lg font-semibold">{heading}</h2>
      <p className="mt-0.5 text-sm text-muted-foreground">
        {sorted.length === 0
          ? "No bookings"
          : `${sorted.length} ${sorted.length === 1 ? "booking" : "bookings"}`}
      </p>
      {sorted.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">Nothing scheduled for this date.</p>
      ) : (
        <ul className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto">
          {sorted.map((event) => {
            const statusRole = event.status ? statusRoleForLabel(event.status) : "neutral";
            return (
              <li key={event.id} className="rounded-2xl bg-muted px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{event.title}</p>
                    {event.guest ? (
                      <p className="mt-0.5 truncate text-sm text-muted-foreground">{event.guest}</p>
                    ) : null}
                    {event.room ? (
                      <p className="mt-0.5 text-xs text-muted-foreground">Room {event.room}</p>
                    ) : null}
                  </div>
                  <span className="shrink-0 tabular-nums text-sm text-muted-foreground">{event.time}</span>
                </div>
                {event.status ? (
                  <p
                    className="mt-2 text-xs font-medium"
                    style={{ color: statusRoleCssVar(statusRole) }}
                  >
                    {event.status}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}

export function OperationsHero() {
  const mock = OPERATIONS_HOME_MOCK;
  const [year, setYear] = useState(mock.calendar.year);
  const [month, setMonth] = useState(mock.calendar.month);
  const [selectedDay, setSelectedDay] = useState(mock.calendar.selectedDay);

  const cells = useMemo(() => monthGrid(year, month), [year, month]);
  const selectedIso = toIsoDate(year, month, selectedDay);
  const selectedEvents = useMemo(
    () => mock.dayEvents.filter((event) => event.date === selectedIso),
    [mock.dayEvents, selectedIso],
  );
  const dotsByDay = useMemo(() => {
    const prefix = `${year}-${pad2(month + 1)}-`;
    const map = new Map<number, string[]>();
    for (const event of mock.dayEvents) {
      if (!event.date.startsWith(prefix)) continue;
      const day = Number(event.date.slice(8));
      const colors = map.get(day) ?? [];
      const color = KIND_DOT[event.kind];
      if (!colors.includes(color)) colors.push(color);
      map.set(day, colors);
    }
    return map;
  }, [mock.dayEvents, month, year]);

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
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {mock.kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)] lg:items-stretch">
        <section className="flex flex-col rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm">
          <div className="mb-6 flex items-center justify-between gap-2">
            <button
              type="button"
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label="Previous month"
              onClick={() => goTo(year, month - 1)}
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <div className="flex min-w-0 items-center justify-center gap-1">
              <Select value={String(month)} onValueChange={(value) => goTo(year, Number(value))}>
                <SelectTrigger
                  aria-label="Month"
                  className="h-10 border-0 bg-transparent px-2 text-lg font-semibold text-foreground shadow-none"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MONTH_OPTIONS.map((label, index) => (
                    <SelectItem key={label} value={String(index)}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={String(year)} onValueChange={(value) => goTo(Number(value), month)}>
                <SelectTrigger
                  aria-label="Year"
                  className="h-10 border-0 bg-transparent px-2 text-lg font-semibold text-foreground shadow-none"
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
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              aria-label="Next month"
              onClick={() => goTo(year, month + 1)}
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-sm font-semibold text-foreground">
            {WEEKDAY_LABELS.map((label) => (
              <div key={label} className="py-2">
                {label}
              </div>
            ))}
          </div>
          <div className="grid flex-1 grid-cols-7 grid-rows-6">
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
                    "flex flex-col items-center justify-center gap-1 rounded-2xl py-2 text-sm",
                    cell.inMonth
                      ? "text-foreground hover:bg-accent"
                      : "text-muted-foreground/40",
                    isSelected &&
                      "bg-primary font-semibold text-primary-foreground hover:bg-primary",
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

        <SelectedDayPanel isoDate={selectedIso} events={selectedEvents} />
      </div>

      
    </div>
  );
}

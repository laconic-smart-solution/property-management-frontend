import { useEffect, useId, useMemo, useState, type CSSProperties } from "react";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  LayoutGrid,
  Search,
  Sparkles,
  Users,
  Wrench,
  X,
  XCircle,
} from "lucide-react";
import { Button, Input, cn } from "@repo/ui";
import { AvailabilityFloorPlanPanel } from "../features/room-availability-floor-plan/AvailabilityFloorPlanPanel";
import { usePrtyAvailability } from "../shared/queries/use-prty-availability";
import type {
  AvailabilityBuildingDto,
  AvailabilityFloorDto,
  AvailabilityState,
  AvailabilityUnitDto,
} from "../shared/types/prty-availability-api.types";

const TIMELINE_START_HOUR = 6;
const TIMELINE_END_HOUR = 22;
const HOURS = Array.from(
  { length: TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1 },
  (_, i) => TIMELINE_START_HOUR + i,
);
/** Minimum width per hour column — timeline scrolls horizontally when needed. */
const HOUR_COL_MIN_PX = 52;
const TIMELINE_MIN_WIDTH_PX = HOURS.length * HOUR_COL_MIN_PX;
const ROOM_LABEL_WIDTH_PX = 152;
const CALENDAR_GRID_MIN_WIDTH_PX = ROOM_LABEL_WIDTH_PX + TIMELINE_MIN_WIDTH_PX;
const CALENDAR_ROW_MIN_HEIGHT_PX = 48;

const calendarGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: `${ROOM_LABEL_WIDTH_PX}px repeat(${HOURS.length}, minmax(${HOUR_COL_MIN_PX}px, 1fr))`,
  minWidth: CALENDAR_GRID_MIN_WIDTH_PX,
};

type ViewMode = "split" | "plan" | "calendar";

const STATE_META: Record<
  AvailabilityState,
  { label: string; bg: string; ring: string; dot: string; text: string }
> = {
  AVAILABLE: {
    label: "Available",
    bg: "bg-emerald-50",
    ring: "ring-emerald-200",
    dot: "bg-emerald-500",
    text: "text-emerald-700",
  },
  BOOKED: {
    label: "Booked today",
    bg: "bg-amber-50",
    ring: "ring-amber-200",
    dot: "bg-amber-500",
    text: "text-amber-700",
  },
  OCCUPIED: {
    label: "Occupied (rented)",
    bg: "bg-indigo-50",
    ring: "ring-indigo-200",
    dot: "bg-indigo-500",
    text: "text-indigo-700",
  },
  MAINTENANCE: {
    label: "Maintenance",
    bg: "bg-rose-50",
    ring: "ring-rose-200",
    dot: "bg-rose-500",
    text: "text-rose-700",
  },
  ON_HOLD: {
    label: "On hold",
    bg: "bg-stone-100",
    ring: "ring-stone-300",
    dot: "bg-stone-500",
    text: "text-stone-700",
  },
  DISABLED: {
    label: "Disabled",
    bg: "bg-stone-200",
    ring: "ring-stone-400",
    dot: "bg-stone-500",
    text: "text-stone-700",
  },
};

const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "ALL", label: "All units" },
  { value: "AVAILABLE", label: "Available" },
  { value: "BOOKED", label: "Booked today" },
  { value: "OCCUPIED", label: "Occupied (rented)" },
  { value: "MAINTENANCE", label: "Maintenance" },
];

function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseHHmm(value: string | null | undefined): number | null {
  if (!value) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (Number.isNaN(h) || Number.isNaN(min)) return null;
  return h + min / 60;
}

function clampToTimeline(start: number, end: number): { left: number; width: number } | null {
  const lo = Math.max(start, TIMELINE_START_HOUR);
  const hi = Math.min(end, TIMELINE_END_HOUR + 1);
  if (hi <= lo) return null;
  const totalSpan = TIMELINE_END_HOUR - TIMELINE_START_HOUR + 1;
  const left = ((lo - TIMELINE_START_HOUR) / totalSpan) * 100;
  const width = ((hi - lo) / totalSpan) * 100;
  return { left, width };
}

function formatHour(h: number): string {
  return `${String(h).padStart(2, "0")}:00`;
}

function normalizeTimeHHmm(value: string | null | undefined): string | null {
  if (!value) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(value.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (Number.isNaN(h) || Number.isNaN(min) || h < 0 || h > 23 || min < 0 || min > 59) {
    return null;
  }
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function toTimeHHmm(value: string | null | undefined): string {
  return normalizeTimeHHmm(value) ?? "—";
}

function addOneHourHHmm(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  const total = h * 60 + m + 60;
  const nh = Math.floor(total / 60) % 24;
  const nm = total % 60;
  return `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}`;
}

function formatBookingTimeRange(
  startRaw: string | null | undefined,
  endRaw: string | null | undefined,
): {
  start: string;
  end: string;
  display: string;
  ariaLabel: string;
  isoStart: string | null;
  isoEnd: string | null;
} | null {
  const start = normalizeTimeHHmm(startRaw);
  if (!start) return null;
  const end = normalizeTimeHHmm(endRaw) ?? addOneHourHHmm(start);
  return {
    start,
    end,
    display: `${start} – ${end}`,
    ariaLabel: `From ${start} to ${end}`,
    isoStart: start.length === 5 ? `${start}:00` : null,
    isoEnd: end.length === 5 ? `${end}:00` : null,
  };
}

function TimelineHourLines({ className }: { className?: string }) {
  return (
    <div
      className={cn("pointer-events-none absolute inset-0 grid", className)}
      style={{
        gridTemplateColumns: `repeat(${HOURS.length}, minmax(${HOUR_COL_MIN_PX}px, 1fr))`,
      }}
      aria-hidden
    >
      {HOURS.map((h, i) => (
        <div
          key={h}
          className={cn(
            "h-full",
            i < HOURS.length - 1 && "border-r border-stone-200/90",
          )}
        />
      ))}
    </div>
  );
}

function BookingTimeRange({
  startTime,
  endTime,
  dateIso,
  variant = "default",
}: {
  startTime: string | null | undefined;
  endTime: string | null | undefined;
  dateIso?: string;
  variant?: "default" | "compact";
}) {
  const range = formatBookingTimeRange(startTime, endTime);
  if (!range) {
    return <span className="text-stone-500">Time not set</span>;
  }

  const datePrefix = dateIso?.trim() ? `${dateIso.trim()}T` : "";

  if (variant === "compact") {
    return (
      <span className="truncate font-medium tabular-nums text-amber-900" title={range.display}>
        {range.display}
      </span>
    );
  }

  return (
    <div
      className="flex shrink-0 flex-col items-center rounded-lg border border-amber-200/80 bg-amber-50 px-3 py-2 text-center"
      role="group"
      aria-label={range.ariaLabel}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide text-amber-800/80">
        Time slot
      </span>
      <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums text-amber-950">
        <time dateTime={range.isoStart && datePrefix ? `${datePrefix}${range.isoStart}` : undefined}>
          {range.start}
        </time>
        <span className="mx-1.5 font-normal text-amber-700" aria-hidden="true">
          –
        </span>
        <time dateTime={range.isoEnd && datePrefix ? `${datePrefix}${range.isoEnd}` : undefined}>
          {range.end}
        </time>
      </p>
      <span className="sr-only">{range.ariaLabel}</span>
    </div>
  );
}

function StatPill({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: number;
  tone: "emerald" | "amber" | "indigo" | "rose" | "stone";
  icon: React.ComponentType<{ className?: string }>;
}) {
  const palette: Record<typeof tone, { bg: string; text: string; sub: string }> = {
    emerald: { bg: "bg-emerald-50", text: "text-emerald-700", sub: "text-emerald-600" },
    amber: { bg: "bg-amber-50", text: "text-amber-700", sub: "text-amber-600" },
    indigo: { bg: "bg-indigo-50", text: "text-indigo-700", sub: "text-indigo-600" },
    rose: { bg: "bg-rose-50", text: "text-rose-700", sub: "text-rose-600" },
    stone: { bg: "bg-stone-50", text: "text-stone-700", sub: "text-stone-500" },
  };
  const p = palette[tone];
  return (
    <div className={`rounded-xl border border-stone-200 ${p.bg} px-4 py-3`}>
      <div className={`flex items-center gap-1.5 ${p.sub}`}>
        <Icon className="size-3.5" />
        <span className="text-[11px] font-medium uppercase tracking-wide">{label}</span>
      </div>
      <p className={`mt-1 text-2xl font-semibold ${p.text}`}>{value}</p>
    </div>
  );
}

/**
 * Returns the set of unit IDs whose state permits booking AND whose existing bookings
 * do not overlap [windowStart, windowEnd]. Null when no window is active.
 */
function computeFreeUnitIdsInWindow(
  units: AvailabilityUnitDto[],
  windowStart: number | null,
  windowEnd: number | null,
): Set<number> | null {
  if (windowStart == null || windowEnd == null || windowEnd <= windowStart) return null;
  const free = new Set<number>();
  for (const u of units) {
    if (
      u.availabilityState === "OCCUPIED" ||
      u.availabilityState === "MAINTENANCE" ||
      u.availabilityState === "ON_HOLD" ||
      u.availabilityState === "DISABLED"
    ) {
      continue;
    }
    let conflict = false;
    for (const b of u.bookings) {
      const bs = parseHHmm(b.startTime);
      const be = parseHHmm(b.endTime) ?? (bs != null ? bs + 1 : null);
      if (bs == null || be == null) continue;
      // overlap test: [bs, be) ∩ [windowStart, windowEnd) ≠ ∅
      if (bs < windowEnd && be > windowStart) {
        conflict = true;
        break;
      }
    }
    if (!conflict) free.add(u.unitId);
  }
  return free;
}

function RoomLabelCell({
  unit,
  isSelected,
}: {
  unit: AvailabilityUnitDto;
  isSelected: boolean;
}) {
  const meta = STATE_META[unit.availabilityState] ?? STATE_META.AVAILABLE;
  const roomName = unit.code || unit.name || `Unit ${unit.unitId}`;
  const bookingCount = unit.bookings.length;

  return (
    <div
      className={cn(
        "sticky left-0 z-10 flex min-h-[var(--calendar-row-h)] flex-col justify-center border-r border-stone-200 bg-white px-2.5 py-1.5 shadow-[4px_0_10px_-6px_rgba(0,0,0,0.12)]",
        isSelected && "border-l-[3px] border-l-[#E7AE59] bg-[#FDF6EB] pl-[calc(0.625rem-3px)]",
      )}
    >
      <p className="truncate text-sm font-semibold leading-tight text-stone-900">{roomName}</p>
      <div className="mt-1 flex flex-wrap items-center gap-1">
        <span
          className={cn(
            "inline-flex max-w-full items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
            meta.bg,
            meta.text,
            "ring-1 ring-inset",
            meta.ring,
          )}
        >
          <span className={cn("size-1.5 shrink-0 rounded-full", meta.dot)} aria-hidden />
          <span className="truncate">{meta.label}</span>
        </span>
        {bookingCount > 0 ? (
          <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900">
            {bookingCount} booking{bookingCount === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>
    </div>
  );
}

function TimelineTrackCell({
  unit,
  windowHighlight,
}: {
  unit: AvailabilityUnitDto;
  windowHighlight?: { left: number; width: number } | null;
}) {
  const meta = STATE_META[unit.availabilityState] ?? STATE_META.AVAILABLE;
  const segments = unit.bookings
    .map((b) => {
      const startHour = parseHHmm(b.startTime);
      const endHour = parseHHmm(b.endTime) ?? (startHour != null ? startHour + 1 : null);
      if (startHour == null || endHour == null) return null;
      const pos = clampToTimeline(startHour, endHour);
      if (!pos) return null;
      const timeRange = formatBookingTimeRange(b.startTime, b.endTime);
      return { ...pos, booking: b, timeRange };
    })
    .filter((s): s is NonNullable<typeof s> => s != null);

  const isBlocked =
    unit.availabilityState === "OCCUPIED" ||
    unit.availabilityState === "MAINTENANCE" ||
    unit.availabilityState === "ON_HOLD" ||
    unit.availabilityState === "DISABLED";

  return (
    <div
      className="relative min-h-[var(--calendar-row-h)] min-w-0 border-b border-stone-100 bg-stone-50/80"
      style={{ gridColumn: `2 / ${HOURS.length + 2}` }}
    >
      <TimelineHourLines />
      {windowHighlight ? (
        <div
          className="pointer-events-none absolute inset-y-0 z-[1] bg-[#FDF6EB]/90 ring-1 ring-inset ring-[#E7AE59]/50"
          style={{ left: `${windowHighlight.left}%`, width: `${windowHighlight.width}%` }}
          aria-hidden
        />
      ) : null}
      {isBlocked ? (
        <div
          className={cn(
            "absolute inset-y-1.5 inset-x-1 z-[2] flex items-center justify-center rounded-md px-2",
            meta.bg,
            "ring-1 ring-inset",
            meta.ring,
          )}
        >
          <span className={cn("truncate text-xs font-medium", meta.text)}>{meta.label}</span>
        </div>
      ) : null}
      {!isBlocked && segments.length === 0 ? (
        <div
          className="absolute inset-y-1.5 inset-x-1 z-[2] flex items-center justify-center rounded-md border border-dashed border-emerald-200/80 bg-emerald-50/50"
          aria-hidden
        >
          <span className="text-xs font-medium text-emerald-800/80">Available</span>
        </div>
      ) : null}
      {segments.map((seg, idx) => {
        const label = seg.timeRange?.display ?? "Booked";
        const customer = seg.booking.customerName?.trim();
        const ref = seg.booking.bookingReference?.trim();
        const tip = [ref ?? "Booking", customer ?? "", label].filter(Boolean).join(" · ");
        const showLabel = seg.width >= 10;
        const showCustomer = seg.width >= 18 && customer;

        return (
          <div
            key={`${seg.booking.bookingId ?? "b"}-${idx}`}
            className="absolute top-1.5 bottom-1.5 z-[3] flex min-w-[2px] flex-col justify-center overflow-hidden rounded-md border border-amber-500/50 bg-amber-400 px-1.5 shadow-sm"
            style={{ left: `${seg.left}%`, width: `${Math.max(seg.width, 2)}%` }}
            title={tip}
          >
            {showLabel ? (
              <span className="truncate text-xs font-semibold tabular-nums text-amber-950">
                {label}
              </span>
            ) : (
              <span className="sr-only">{tip}</span>
            )}
            {showCustomer ? (
              <span className="truncate text-[11px] font-medium text-amber-950/90">{customer}</span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function UnitTimelineRow({
  unit,
  windowHighlight,
  isSelected,
  onSelect,
  rowIndex,
}: {
  unit: AvailabilityUnitDto;
  windowHighlight?: { left: number; width: number } | null;
  isSelected: boolean;
  onSelect: (id: number) => void;
  rowIndex: number;
}) {
  const meta = STATE_META[unit.availabilityState] ?? STATE_META.AVAILABLE;
  const roomName = unit.code || unit.name || `Unit ${unit.unitId}`;
  const bookingCount = unit.bookings.length;

  return (
    <div
      role="row"
      aria-rowindex={rowIndex + 2}
      aria-selected={isSelected}
      className={cn(
        "contents",
        isSelected && "[&_.timeline-track>div]:bg-[#FDF6EB]/30",
      )}
    >
      <button
        type="button"
        className={cn(
          "contents cursor-pointer text-left focus-visible:outline-none",
          "focus-visible:[&_.room-label>div]:ring-2 focus-visible:[&_.room-label>div]:ring-[#E7AE59] focus-visible:[&_.room-label>div]:ring-offset-1",
        )}
        onClick={() => onSelect(unit.unitId)}
        aria-label={`${roomName}, ${meta.label}${bookingCount > 0 ? `, ${bookingCount} booking${bookingCount === 1 ? "" : "s"}` : ", no bookings"}. Select to highlight on floor plan.`}
      >
        <div className="room-label">
          <RoomLabelCell unit={unit} isSelected={isSelected} />
        </div>
        <div className="timeline-track">
          <TimelineTrackCell unit={unit} windowHighlight={windowHighlight} />
        </div>
      </button>
    </div>
  );
}

function CalendarGridHeader() {
  return (
    <div role="row" className="contents" aria-rowindex={1}>
      <div
        role="columnheader"
        className="sticky left-0 top-0 z-30 flex items-end border-b border-r border-stone-200 bg-stone-50 px-2.5 pb-2 pt-2 text-xs font-semibold uppercase tracking-wide text-stone-600 shadow-[4px_0_10px_-6px_rgba(0,0,0,0.08)]"
      >
        Room
      </div>
      {HOURS.map((h, i) => (
        <div
          key={h}
          role="columnheader"
          className={cn(
            "sticky top-0 z-20 border-b border-stone-200 bg-stone-50 px-0.5 pb-2 pt-2 text-center",
            i < HOURS.length - 1 && "border-r border-stone-200",
          )}
        >
          <time
            className="block text-xs font-semibold tabular-nums text-stone-700"
            dateTime={`1970-01-01T${formatHour(h)}:00`}
          >
            {formatHour(h)}
          </time>
        </div>
      ))}
    </div>
  );
}

function HourlyCalendarPanel({
  date,
  units,
  windowHighlight,
  selectedUnitId,
  onSelectUnit,
  onClearSelection,
  emptyWhenNoSelection = false,
  emptyHint,
}: {
  date: string;
  units: AvailabilityUnitDto[];
  windowHighlight?: { left: number; width: number } | null;
  selectedUnitId: number | null;
  onSelectUnit: (id: number) => void;
  onClearSelection: () => void;
  emptyWhenNoSelection?: boolean;
  emptyHint?: string;
}) {
  const titleId = useId();
  const hintId = useId();
  const scrollHintId = useId();
  const selectedUnit = useMemo(
    () => units.find((u) => u.unitId === selectedUnitId) ?? null,
    [selectedUnitId, units],
  );

  const hourRows = useMemo(() => {
    if (!selectedUnit) return [];

    const state = selectedUnit.availabilityState;
    const blocked =
      state === "OCCUPIED" ||
      state === "MAINTENANCE" ||
      state === "ON_HOLD" ||
      state === "DISABLED";

    const from = parseHHmm(selectedUnit.availableFromTime) ?? TIMELINE_START_HOUR;
    const to = parseHHmm(selectedUnit.availableToTime) ?? TIMELINE_END_HOUR + 1;

    const rows: {
      hour: number;
      label: string;
      status: "BOOKED" | "FREE" | "CLOSED" | "BLOCKED";
      detail?: string;
      bookingRef?: string;
      customer?: string;
    }[] = [];

    for (let h = TIMELINE_START_HOUR; h <= TIMELINE_END_HOUR; h += 1) {
      const start = h;
      const end = h + 1;
      const label = `${formatHour(h)} – ${formatHour(h + 1)}`;

      if (blocked) {
        rows.push({
          hour: h,
          label,
          status: "BLOCKED",
          detail: STATE_META[state]?.label ?? state,
        });
        continue;
      }

      // Outside operating window
      if (end <= from || start >= to) {
        rows.push({ hour: h, label, status: "CLOSED" });
        continue;
      }

      const booking = selectedUnit.bookings.find((b) => {
        const bs = parseHHmm(b.startTime);
        const be = parseHHmm(b.endTime) ?? (bs != null ? bs + 1 : null);
        if (bs == null || be == null) return false;
        return bs < end && be > start;
      });

      if (booking) {
        const tr = formatBookingTimeRange(booking.startTime, booking.endTime);
        rows.push({
          hour: h,
          label,
          status: "BOOKED",
          detail: tr?.display ?? "Booked",
          bookingRef: booking.bookingReference ?? undefined,
          customer: booking.customerName ?? undefined,
        });
      } else {
        rows.push({ hour: h, label, status: "FREE" });
      }
    }

    return rows;
  }, [selectedUnit]);

  return (
    <section
      className="flex min-h-[280px] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white shadow-sm"
      aria-labelledby={titleId}
    >
      <header className="shrink-0 border-b border-stone-100 px-3 py-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h4 id={titleId} className="text-sm font-semibold text-stone-900">
              {selectedUnit ? "Room schedule" : "Hourly calendar"}
            </h4>
            <p className="mt-0.5 text-xs text-stone-500">
              <time dateTime={date}>{date}</time>
              <span aria-hidden="true"> · </span>
              {formatHour(TIMELINE_START_HOUR)}–{formatHour(TIMELINE_END_HOUR)}
            </p>
          </div>
          {selectedUnit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClearSelection}
            >
              <X className="mr-1.5 size-4" /> All rooms
            </Button>
          ) : (
            <span className="rounded-full bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-600">
              {units.length} room{units.length === 1 ? "" : "s"}
            </span>
          )}
        </div>
        {selectedUnit ? (
          <div className="mt-2 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-stone-900">
                  {selectedUnit.code || selectedUnit.name || `Unit ${selectedUnit.unitId}`}
                </p>
                <p className="mt-0.5 text-xs text-stone-600">
                  <span className="font-medium text-stone-700">Available:</span>{" "}
                  {toTimeHHmm(selectedUnit.availableFromTime)}{" "}
                  –{" "}
                  {toTimeHHmm(selectedUnit.availableToTime)}
                </p>
              </div>
              <span
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
                  STATE_META[selectedUnit.availabilityState]?.bg ?? "bg-stone-100",
                  STATE_META[selectedUnit.availabilityState]?.text ?? "text-stone-700",
                  STATE_META[selectedUnit.availabilityState]?.ring ?? "ring-stone-200",
                )}
              >
                <span
                  className={cn(
                    "size-2 rounded-full",
                    STATE_META[selectedUnit.availabilityState]?.dot ?? "bg-stone-400",
                  )}
                  aria-hidden
                />
                {STATE_META[selectedUnit.availabilityState]?.label ?? selectedUnit.availabilityState}
              </span>
            </div>
          </div>
        ) : (
          <ul
            className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-stone-600"
            aria-label="Timeline legend"
          >
            <li className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-5 rounded border border-dashed border-emerald-300 bg-emerald-50"
                aria-hidden
              />
              Available
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-5 rounded bg-amber-400 ring-1 ring-amber-500/50"
                aria-hidden
              />
              Booked slot
            </li>
            <li className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-5 rounded bg-indigo-100 ring-1 ring-indigo-200"
                aria-hidden
              />
              Occupied / blocked
            </li>
          </ul>
        )}
      </header>

      <p id={hintId} className="sr-only">
        Interactive schedule grid. Room names stay fixed on the left when scrolling horizontally.
        Press a row to select that room on the floor plan.
      </p>
      <p id={scrollHintId} className="sr-only">
        Hours run from {formatHour(TIMELINE_START_HOUR)} through {formatHour(TIMELINE_END_HOUR)}.
      </p>

      <div
        className="min-h-0 flex-1 overflow-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#E7AE59]/60"
        tabIndex={0}
        role="region"
        aria-labelledby={titleId}
        aria-describedby={`${hintId} ${scrollHintId}`}
        style={
          {
            "--calendar-row-h": `${CALENDAR_ROW_MIN_HEIGHT_PX}px`,
          } as CSSProperties
        }
      >
        {selectedUnit ? (
          <div className="p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
              Hour-by-hour
            </p>
            <ol className="mt-2 space-y-2" role="list">
              {hourRows.map((r) => {
                const tone =
                  r.status === "BOOKED"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : r.status === "FREE"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : r.status === "BLOCKED"
                        ? "border-indigo-200 bg-indigo-50 text-indigo-900"
                        : "border-stone-200 bg-white text-stone-700";
                const dot =
                  r.status === "BOOKED"
                    ? "bg-amber-500"
                    : r.status === "FREE"
                      ? "bg-emerald-500"
                      : r.status === "BLOCKED"
                        ? "bg-indigo-500"
                        : "bg-stone-300";

                return (
                  <li
                    key={r.hour}
                    className={cn(
                      "flex items-start justify-between gap-3 rounded-lg border px-3 py-2",
                      tone,
                    )}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={cn("mt-1 size-2 rounded-full", dot)} aria-hidden />
                        <p className="font-mono text-sm font-semibold tabular-nums">
                          {r.label}
                        </p>
                      </div>
                      {r.status === "BOOKED" ? (
                        <p className="mt-1 text-xs leading-snug text-amber-900/90">
                          {r.detail}
                          {r.customer ? ` · ${r.customer}` : ""}
                          {r.bookingRef ? ` · ${r.bookingRef}` : ""}
                        </p>
                      ) : r.status === "BLOCKED" ? (
                        <p className="mt-1 text-xs text-indigo-900/90">{r.detail}</p>
                      ) : r.status === "CLOSED" ? (
                        <p className="mt-1 text-xs text-stone-500">Outside available hours</p>
                      ) : (
                        <p className="mt-1 text-xs text-emerald-800/80">Free</p>
                      )}
                    </div>
                    <span className="shrink-0 rounded-full bg-white/70 px-2 py-1 text-[11px] font-semibold">
                      {r.status === "BOOKED"
                        ? "Booked"
                        : r.status === "FREE"
                          ? "Free"
                          : r.status === "BLOCKED"
                            ? "Blocked"
                            : "Closed"}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        ) : emptyWhenNoSelection ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center gap-3 px-6 py-10 text-center">
            <div className="flex size-12 items-center justify-center rounded-xl bg-stone-100">
              <LayoutGrid className="size-5 text-stone-400" aria-hidden />
            </div>
            <div>
              <p className="text-sm font-semibold text-stone-800">
                No room selected
              </p>
              <p className="mt-1 text-xs leading-snug text-stone-500">
                Click a room on the floor plan to see its available hours and
                hour-by-hour bookings.
              </p>
            </div>
          </div>
        ) : units.length === 0 ? (
          <p className="px-4 py-10 text-center text-sm text-stone-500">
            {emptyHint ?? "No rooms to show."}
          </p>
        ) : (
          <div
            role="grid"
            aria-rowcount={units.length + 1}
            aria-colcount={HOURS.length + 1}
            className="w-max min-w-full"
            style={calendarGridStyle}
          >
            <CalendarGridHeader />
            {units.map((unit, index) => (
              <UnitTimelineRow
                key={`${unit.unitId}-${unit.code ?? index}`}
                unit={unit}
                rowIndex={index}
                windowHighlight={windowHighlight}
                isSelected={selectedUnitId === unit.unitId}
                onSelect={onSelectUnit}
              />
            ))}
          </div>
        )}
      </div>

      <footer className="shrink-0 border-t border-stone-100 bg-stone-50/80 px-3 py-2 text-xs text-stone-600">
        {selectedUnit ? (
          <span>
            <span className="font-medium text-stone-700">Tip:</span> Use the list to quickly see
            free vs booked hours, and click “All rooms” to go back.
          </span>
        ) : emptyWhenNoSelection ? (
          <span>
            <span className="font-medium text-stone-700">Tip:</span> Select a room on the floor
            plan to open its schedule.
          </span>
        ) : (
          <span>
            <span className="font-medium text-stone-700">Tip:</span> Scroll sideways for all hours ·
            click a row to sync with the floor plan
          </span>
        )}
      </footer>
    </section>
  );
}

export function RoomAvailabilityPage() {
  const [date, setDate] = useState<string>(todayIso());
  const [projectId, setProjectId] = useState<string>("");
  const [buildingId, setBuildingId] = useState<string>("");
  const [floorId, setFloorId] = useState<string>("");
  const [status, setStatus] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
  /** Optional "show me rooms free between X and Y" filter (HH:mm strings). */
  const [freeFrom, setFreeFrom] = useState<string>("");
  const [freeTo, setFreeTo] = useState<string>("");
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [selectedUnitId, setSelectedUnitId] = useState<number | null>(null);

  const params = useMemo(
    () => ({
      date,
      projectId: projectId ? Number(projectId) : undefined,
      buildingId: buildingId ? Number(buildingId) : undefined,
      floorId: floorId ? Number(floorId) : undefined,
      status: status === "ALL" ? undefined : status,
    }),
    [date, projectId, buildingId, floorId, status],
  );

  const { data, isLoading, error } = usePrtyAvailability(params, true);

  const buildings: AvailabilityBuildingDto[] = data?.buildings ?? [];
  const projects = data?.projects ?? [];

  const allBuildingsForFilter = useMemo(() => {
    const map = new Map<number, { id: number; name: string; projectId: number | null }>();
    buildings.forEach((b) =>
      map.set(b.buildingId, { id: b.buildingId, name: b.buildingName, projectId: b.projectId }),
    );
    return Array.from(map.values()).filter(
      (b) => !projectId || String(b.projectId) === projectId,
    );
  }, [buildings, projectId]);

  const allFloorsForFilter = useMemo(() => {
    const floors: { id: number; name: string; buildingId: number }[] = [];
    buildings.forEach((b) => {
      if (buildingId && String(b.buildingId) !== buildingId) return;
      b.floors.forEach((f) =>
        floors.push({ id: f.floorId, name: f.floorName, buildingId: b.buildingId }),
      );
    });
    return floors;
  }, [buildings, buildingId]);

  const windowStart = freeFrom ? parseHHmm(freeFrom) : null;
  const windowEnd = freeTo ? parseHHmm(freeTo) : null;
  const hasTimeWindow =
    windowStart != null && windowEnd != null && windowEnd > windowStart;

  /** Time-range highlight on the calendar (percentage of timeline span). */
  const windowHighlight = useMemo(() => {
    if (!hasTimeWindow) return null;
    return clampToTimeline(windowStart, windowEnd);
  }, [hasTimeWindow, windowStart, windowEnd]);

  const filteredBuildings = useMemo<AvailabilityBuildingDto[]>(() => {
    const term = search.trim().toLowerCase();
    return buildings
      .map((b) => ({
        ...b,
        floors: b.floors
          .map((f) => {
            const freeSet = computeFreeUnitIdsInWindow(f.units, windowStart, windowEnd);
            const units = f.units.filter((u) => {
              if (term) {
                const haystack = [
                  u.code,
                  u.name,
                  u.displayName,
                  u.unitType,
                  ...u.bookings.map((bk) => bk.customerName ?? ""),
                  ...u.bookings.map((bk) => bk.bookingReference ?? ""),
                ]
                  .filter(Boolean)
                  .join(" ")
                  .toLowerCase();
                if (!haystack.includes(term)) return false;
              }
              if (freeSet && !freeSet.has(u.unitId)) return false;
              return true;
            });
            return { ...f, units };
          })
          .filter((f) => f.units.length > 0),
      }))
      .filter((b) => b.floors.length > 0);
  }, [buildings, search, windowStart, windowEnd]);

  /** Per-floor highlight set: when the time-window filter is active, every visible unit is "matched". */
  const floorHighlight = useMemo(() => {
    if (!hasTimeWindow) return new Map<number, Set<number>>();
    const m = new Map<number, Set<number>>();
    for (const b of filteredBuildings) {
      for (const f of b.floors) {
        m.set(f.floorId, new Set(f.units.map((u) => u.unitId)));
      }
    }
    return m;
  }, [filteredBuildings, hasTimeWindow]);

  const summary = data?.summary;

  const allUnitsFlat: { unit: AvailabilityUnitDto; floor: AvailabilityFloorDto; building: AvailabilityBuildingDto }[] =
    useMemo(() => {
      const out: { unit: AvailabilityUnitDto; floor: AvailabilityFloorDto; building: AvailabilityBuildingDto }[] = [];
      filteredBuildings.forEach((b) =>
        b.floors.forEach((f) =>
          f.units.forEach((u) => out.push({ unit: u, floor: f, building: b })),
        ),
      );
      return out;
    }, [filteredBuildings]);

  /** Auto-clear selection if the selected unit was filtered out. */
  useEffect(() => {
    if (selectedUnitId == null) return;
    if (!allUnitsFlat.some((row) => row.unit.unitId === selectedUnitId)) {
      setSelectedUnitId(null);
    }
  }, [allUnitsFlat, selectedUnitId]);

  const selectedDetail = useMemo(
    () => allUnitsFlat.find((row) => row.unit.unitId === selectedUnitId) ?? null,
    [allUnitsFlat, selectedUnitId],
  );

  function resetFilters() {
    setProjectId("");
    setBuildingId("");
    setFloorId("");
    setStatus("ALL");
    setSearch("");
    setFreeFrom("");
    setFreeTo("");
  }

  const visibleUnitCount = allUnitsFlat.length;
  const hasActiveFilters =
    Boolean(projectId) ||
    Boolean(buildingId) ||
    Boolean(floorId) ||
    status !== "ALL" ||
    Boolean(search) ||
    hasTimeWindow;

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Room Availability</h2>
          <p className="mt-0.5 text-sm text-stone-500">
            Floor plan + hourly calendar for the front desk — pick a date, filter rooms, see what's
            booked vs free at a glance.
          </p>
        </div>
        <ViewModeToggle value={viewMode} onChange={setViewMode} />
      </div>

      {/* Filter row */}
      <div className="rounded-xl border border-stone-200 bg-white p-3">
        <div className="flex flex-wrap items-end gap-3">
          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Date
            </label>
            <div className="flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1.5">
              <CalendarDays className="size-3.5 text-stone-400" />
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="border-0 bg-transparent text-sm text-stone-900 outline-none"
                aria-label="Date"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Project
            </label>
            <select
              value={projectId}
              onChange={(e) => {
                setProjectId(e.target.value);
                setBuildingId("");
                setFloorId("");
              }}
              className="rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p.projectId} value={p.projectId}>
                  {p.projectName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Building
            </label>
            <select
              value={buildingId}
              onChange={(e) => {
                setBuildingId(e.target.value);
                setFloorId("");
              }}
              className="rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
            >
              <option value="">All buildings</option>
              {allBuildingsForFilter.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Floor
            </label>
            <select
              value={floorId}
              onChange={(e) => setFloorId(e.target.value)}
              className="rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
            >
              <option value="">All floors</option>
              {allFloorsForFilter.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="rounded-md border border-stone-200 bg-white px-2 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-400"
            >
              {STATUS_FILTERS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-[200px] flex-1 flex-col gap-1">
            <label className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
              Search
            </label>
            <div className="flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2">
              <Search className="size-3.5 text-stone-400" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Room code, customer, or booking ref…"
                className="h-8 border-0 bg-transparent px-1 text-sm shadow-none focus-visible:ring-0"
                aria-label="Search rooms, customers, or booking references"
              />
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={resetFilters} disabled={!hasActiveFilters}>
            <Filter className="mr-1.5 size-3.5" /> Reset
          </Button>
        </div>

        {/* Free-time-range filter — promoted to a clear callout so it's the obvious tool for "which rooms are free between X and Y". */}
        <div className="mt-3 flex flex-wrap items-end gap-3 rounded-lg border border-[#E7AE59]/40 bg-[#FDF6EB]/60 px-3 py-2">
          <div className="flex items-center gap-2 text-[#8a5a14]">
            <Sparkles className="size-4" aria-hidden />
            <p className="text-[11px] font-semibold uppercase tracking-wide">
              Show rooms free between
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex flex-col gap-0.5">
              <span className="sr-only">From time</span>
              <input
                type="time"
                value={freeFrom}
                onChange={(e) => setFreeFrom(e.target.value)}
                step={900}
                className="h-8 rounded-md border border-stone-200 bg-white px-2 text-sm tabular-nums text-stone-900 outline-none focus:border-[#E7AE59]"
                aria-label="Free from time"
              />
            </label>
            <span className="text-xs font-medium text-stone-500">–</span>
            <label className="flex flex-col gap-0.5">
              <span className="sr-only">To time</span>
              <input
                type="time"
                value={freeTo}
                onChange={(e) => setFreeTo(e.target.value)}
                step={900}
                className="h-8 rounded-md border border-stone-200 bg-white px-2 text-sm tabular-nums text-stone-900 outline-none focus:border-[#E7AE59]"
                aria-label="Free to time"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {[
              { label: "Morning · 09–12", from: "09:00", to: "12:00" },
              { label: "Afternoon · 13–17", from: "13:00", to: "17:00" },
              { label: "Evening · 18–21", from: "18:00", to: "21:00" },
            ].map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => {
                  setFreeFrom(q.from);
                  setFreeTo(q.to);
                }}
                className="rounded-full border border-stone-200 bg-white px-2.5 py-1 font-medium text-stone-600 transition-colors hover:border-[#E7AE59] hover:text-[#8a5a14]"
              >
                {q.label}
              </button>
            ))}
          </div>
          {hasTimeWindow ? (
            <button
              type="button"
              onClick={() => {
                setFreeFrom("");
                setFreeTo("");
              }}
              className="ml-auto inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-1 text-[11px] font-medium text-stone-600 transition-colors hover:bg-stone-50"
            >
              <X className="size-3" /> Clear time range
            </button>
          ) : null}
          {hasTimeWindow ? (
            <p className="basis-full text-[11px] text-[#8a5a14]">
              Showing only rooms that are <strong>free the entire span</strong> {freeFrom}–{freeTo}.
              Matching rooms stay vivid on the floor plan; others fade out.
            </p>
          ) : (
            <p className="basis-full text-[11px] text-stone-500">
              Pick a time window to see only rooms that are free for the whole span — and watch the
              floor plan dim everything else.
            </p>
          )}
        </div>

        {/* Legend */}
        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-stone-100 pt-2 text-[11px] text-stone-500">
          <span className="font-medium uppercase tracking-wide text-stone-400">Legend:</span>
          {(["AVAILABLE", "BOOKED", "OCCUPIED", "MAINTENANCE", "ON_HOLD"] as AvailabilityState[]).map(
            (s) => (
              <span key={s} className="inline-flex items-center gap-1.5">
                <span className={`size-2 rounded-full ${STATE_META[s].dot}`} />
                <span className={STATE_META[s].text}>{STATE_META[s].label}</span>
              </span>
            ),
          )}
        </div>
      </div>

      {/* Summary */}
      {summary ? (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <StatPill label="Available" value={summary.availableUnits} tone="emerald" icon={CheckCircle2} />
          <StatPill label="Booked today" value={summary.bookedUnits} tone="amber" icon={Clock} />
          <StatPill label="Occupied" value={summary.occupiedUnits} tone="indigo" icon={Users} />
          <StatPill label="Maintenance" value={summary.maintenanceUnits} tone="rose" icon={Wrench} />
          <StatPill label="Total rooms" value={summary.totalUnits} tone="stone" icon={Building2} />
        </div>
      ) : null}

      {hasActiveFilters ? (
        <p className="text-xs text-stone-500" aria-live="polite">
          <strong className="font-semibold text-stone-700">{visibleUnitCount}</strong> room
          {visibleUnitCount === 1 ? "" : "s"} match your current filters.
        </p>
      ) : null}

      {isLoading ? (
        <p className="rounded-xl border border-stone-200 bg-white p-6 text-center text-sm text-stone-500">
          Loading availability…
        </p>
      ) : null}
      {error ? (
        <p className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </p>
      ) : null}
      {!isLoading && !error && filteredBuildings.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center">
          <Building2 className="mx-auto size-8 text-stone-300" />
          <p className="mt-2 text-sm font-medium text-stone-700">No rooms match your filters</p>
          <p className="mt-1 text-xs text-stone-500">
            {hasTimeWindow
              ? "No room is free for the entire selected time window. Try a shorter window or reset filters."
              : "Try resetting filters or picking a different date."}
          </p>
        </div>
      ) : null}

      {/* Per building / per floor */}
      {filteredBuildings.map((building) => (
        <div key={building.buildingId} className="rounded-xl border border-stone-200 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex size-9 items-center justify-center rounded-lg bg-[#FDF6EB]">
                <Building2 className="size-4 text-[#B07D2E]" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-stone-900">
                  {building.buildingName}
                </h3>
                <p className="text-[11px] text-stone-500">
                  {building.projectName ?? "—"} · {building.totalFloors} floor
                  {building.totalFloors === 1 ? "" : "s"} · {building.totalUnits} room
                  {building.totalUnits === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">
                <span className="size-1.5 rounded-full bg-emerald-500" /> {building.availableUnits} free
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">
                <span className="size-1.5 rounded-full bg-amber-500" /> {building.bookedUnits} booked
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-700">
                <span className="size-1.5 rounded-full bg-indigo-500" /> {building.occupiedUnits} occupied
              </span>
            </div>
          </div>

          {building.floors.map((floor) => {
            const highlight = floorHighlight.get(floor.floorId) ?? null;
            return (
              <FloorSection
                key={floor.floorId}
                floor={floor}
                date={date}
                viewMode={viewMode}
                windowHighlight={windowHighlight}
                hasTimeWindow={hasTimeWindow}
                highlightedUnitIds={highlight}
                selectedUnitId={selectedUnitId}
                onSelectUnitPlan={(id) =>
                  setSelectedUnitId((prev) => (id == null ? null : prev === id ? null : id))
                }
                onSelectUnitRow={(id) =>
                  setSelectedUnitId((prev) => (prev === id ? null : id))
                }
              />
            );
          })}
        </div>
      ))}

      {/* Selected unit drawer (inline) */}
      {selectedDetail ? (
        <div className="rounded-xl border border-[#E7AE59]/40 bg-gradient-to-r from-[#FDF6EB] to-white p-4 shadow-sm">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Selected room
              </p>
              <h3 className="mt-0.5 text-base font-semibold text-stone-900">
                {selectedDetail.unit.code || selectedDetail.unit.name}
                <span className="ml-2 text-xs font-normal text-stone-500">
                  {selectedDetail.building.buildingName} · {selectedDetail.floor.floorName}
                </span>
              </h3>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setSelectedUnitId(null)}
              className="text-stone-500"
            >
              <XCircle className="mr-1 size-4" /> Close
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
            <div>
              <p className="text-[11px] uppercase tracking-wide text-stone-500">Type</p>
              <p className="text-stone-900">{selectedDetail.unit.unitType ?? "—"}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-stone-500">Capacity</p>
              <p className="text-stone-900">{selectedDetail.unit.capacity ?? "—"}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-stone-500">Area</p>
              <p className="text-stone-900">
                {selectedDetail.unit.totalAreaSqm
                  ? `${selectedDetail.unit.totalAreaSqm} m²`
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wide text-stone-500">Status</p>
              <p className="text-stone-900">
                {STATE_META[selectedDetail.unit.availabilityState]?.label ?? selectedDetail.unit.availabilityState}
              </p>
            </div>
          </div>

          <SelectedRoomAvailability unit={selectedDetail.unit} date={date} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Status-aware "what can I do with this room today?" card.
 *
 * The previous version always rendered "no bookings → open for booking", which is
 * actively wrong for rented/maintenance/on-hold rooms (they have empty `bookings`
 * but are not available). This branches on `availabilityState` so each state shows
 * a faithful message, and adds an explicit "Free windows" list for bookable rooms.
 */
function SelectedRoomAvailability({
  unit,
  date,
}: {
  unit: AvailabilityUnitDto;
  date: string;
}) {
  const state = unit.availabilityState;

  const sortedBookings = useMemo(() => {
    return [...unit.bookings]
      .map((b) => {
        const s = parseHHmm(b.startTime);
        const e = parseHHmm(b.endTime) ?? (s != null ? s + 1 : null);
        return { b, s, e };
      })
      .filter((x): x is { b: typeof x.b; s: number; e: number } => x.s != null && x.e != null)
      .sort((a, b) => a.s - b.s);
  }, [unit.bookings]);

  /** Free intervals between bookings (within the building's operating window if known, else the timeline span). */
  const freeWindows = useMemo(() => {
    const fromHour =
      parseHHmm(unit.availableFromTime) ?? TIMELINE_START_HOUR;
    const toHour =
      parseHHmm(unit.availableToTime) ?? TIMELINE_END_HOUR + 1;
    if (toHour <= fromHour) return [];
    const blocks = sortedBookings.map((x) => ({ s: x.s, e: x.e }));
    const out: { start: string; end: string }[] = [];
    let cursor = fromHour;
    for (const blk of blocks) {
      const s = Math.max(blk.s, fromHour);
      const e = Math.min(blk.e, toHour);
      if (e <= cursor) continue;
      if (s > cursor) {
        out.push({ start: hourToHHmm(cursor), end: hourToHHmm(s) });
      }
      cursor = Math.max(cursor, e);
    }
    if (cursor < toHour) {
      out.push({ start: hourToHHmm(cursor), end: hourToHHmm(toHour) });
    }
    return out;
  }, [sortedBookings, unit.availableFromTime, unit.availableToTime]);

  if (state === "OCCUPIED") {
    return (
      <div className="mt-3 rounded-md border border-indigo-200 bg-indigo-50/80 p-3">
        <div className="flex items-center gap-2 text-indigo-800">
          <Users className="size-4" aria-hidden />
          <p className="text-sm font-semibold">Room is currently rented</p>
        </div>
        <p className="mt-1 text-xs text-indigo-700/90">
          This unit is rented out on {date} and is not available for hourly booking. Check the
          rental contract in Property Management for the tenant and end date.
        </p>
      </div>
    );
  }

  if (state === "MAINTENANCE") {
    return (
      <div className="mt-3 rounded-md border border-rose-200 bg-rose-50/80 p-3">
        <div className="flex items-center gap-2 text-rose-800">
          <Wrench className="size-4" aria-hidden />
          <p className="text-sm font-semibold">Under maintenance</p>
        </div>
        <p className="mt-1 text-xs text-rose-700/90">
          This room is flagged for maintenance on {date}. Free it up in Property Management once
          the work is done.
        </p>
      </div>
    );
  }

  if (state === "ON_HOLD") {
    return (
      <div className="mt-3 rounded-md border border-stone-300 bg-stone-50 p-3">
        <div className="flex items-center gap-2 text-stone-700">
          <Clock className="size-4" aria-hidden />
          <p className="text-sm font-semibold">On hold</p>
        </div>
        <p className="mt-1 text-xs text-stone-600">
          The room is on hold on {date}. Bookings are paused until the hold is released.
        </p>
      </div>
    );
  }

  if (state === "DISABLED") {
    return (
      <div className="mt-3 rounded-md border border-stone-300 bg-stone-100 p-3">
        <div className="flex items-center gap-2 text-stone-700">
          <XCircle className="size-4" aria-hidden />
          <p className="text-sm font-semibold">Disabled</p>
        </div>
        <p className="mt-1 text-xs text-stone-600">
          This unit is disabled and cannot be booked. Re-enable it in Property Management.
        </p>
      </div>
    );
  }

  // AVAILABLE or BOOKED — show bookings and free windows.
  const hasBookings = sortedBookings.length > 0;
  return (
    <div className="mt-3 space-y-2">
      {hasBookings ? (
        <div className="rounded-md border border-stone-200 bg-white p-3">
          <p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-stone-500">
            Bookings on {date}
          </p>
          <ul className="space-y-2" role="list">
            {sortedBookings.map(({ b }, i) => (
              <li
                key={`${b.bookingId ?? "b"}-${i}`}
                className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50/80 p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <BookingTimeRange startTime={b.startTime} endTime={b.endTime} dateIso={date} />
                <div className="min-w-0 flex-1 sm:px-2">
                  <p className="truncate text-sm font-medium text-stone-900">
                    {b.customerName ?? "Guest"}
                  </p>
                  <p className="mt-0.5 text-[11px] text-stone-500">
                    {b.bookingReference ?? `#${b.bookingId ?? ""}`}
                    {b.status ? ` · ${b.status}` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {freeWindows.length > 0 ? (
        <div className="rounded-md border border-emerald-200 bg-emerald-50/80 p-3">
          <div className="flex items-center gap-2 text-emerald-800">
            <CheckCircle2 className="size-4" aria-hidden />
            <p className="text-sm font-semibold">
              {hasBookings ? "Free windows on this date" : "Open all day"}
            </p>
          </div>
          <ul className="mt-2 flex flex-wrap gap-1.5" role="list">
            {freeWindows.map((w, i) => (
              <li
                key={`${w.start}-${w.end}-${i}`}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-white px-2 py-1 font-mono text-[11px] font-semibold tabular-nums text-emerald-800"
              >
                {w.start} – {w.end}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Fully booked on {date} during operating hours.
        </p>
      )}
    </div>
  );
}

/** Decimal hours (e.g. 13.5) → "HH:mm". */
function hourToHHmm(hour: number): string {
  const safe = Math.max(0, Math.min(24, hour));
  const h = Math.floor(safe);
  const m = Math.round((safe - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function FloorSection({
  floor,
  date,
  viewMode,
  windowHighlight,
  hasTimeWindow,
  highlightedUnitIds,
  selectedUnitId,
  onSelectUnitPlan,
  onSelectUnitRow,
}: {
  floor: AvailabilityFloorDto;
  date: string;
  viewMode: ViewMode;
  windowHighlight: { left: number; width: number } | null;
  hasTimeWindow: boolean;
  highlightedUnitIds: Set<number> | null;
  selectedUnitId: number | null;
  /** Called from the floor plan (null = background click). */
  onSelectUnitPlan: (id: number | null) => void;
  /** Called from calendar row click. */
  onSelectUnitRow: (id: number) => void;
}) {
  const showPlan = viewMode !== "calendar";
  const showCalendar = viewMode !== "plan";
  const splitHorizontally = viewMode === "split";
  const splitContainerHeightPx = 560;
  const floorPlanCanvasHeightPx = splitHorizontally ? 504 : viewMode === "plan" ? 640 : 460;

  const freeNow = floor.units.filter((u) => u.availabilityState === "AVAILABLE").length;
  const bookedNow = floor.units.filter((u) => u.availabilityState === "BOOKED").length;

  return (
    <div className="border-b border-stone-100 last:border-b-0">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
        <div className="flex items-center gap-2">
          <LayoutGrid className="size-3.5 text-stone-400" aria-hidden />
          <p className="text-sm font-medium text-stone-800">{floor.floorName}</p>
          <span className="text-[11px] text-stone-400">
            {floor.units.length} room{floor.units.length === 1 ? "" : "s"} shown
          </span>
          {hasTimeWindow ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
              <Sparkles className="size-3" /> {floor.units.length} match time window
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                {freeNow} free
              </span>
              {bookedNow > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                  {bookedNow} booked
                </span>
              ) : null}
            </>
          )}
        </div>
      </div>

      <div
        className={cn(
          "grid gap-3 px-4 pb-4",
          splitHorizontally ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1",
        )}
      >
        {showPlan ? (
          <div
            className={cn(
              "min-w-0",
              splitHorizontally ? "lg:col-span-7" : "",
            )}
            style={splitHorizontally ? { height: splitContainerHeightPx } : undefined}
          >
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Floor plan
              </p>
              <p
                className="hidden text-[10px] text-stone-400 md:block"
                title="Scroll wheel zooms, drag pans. Use the toolbar in the top-right for keyboard or button control."
              >
                Click a room to select · scroll to zoom · drag empty space to pan
              </p>
            </div>
            <AvailabilityFloorPlanPanel
              floorId={floor.floorId}
              units={floor.units}
              selectedUnitId={selectedUnitId}
              onSelectUnitId={onSelectUnitPlan}
              highlightedUnitIds={highlightedUnitIds}
              height={floorPlanCanvasHeightPx}
            />
          </div>
        ) : null}

        {showCalendar ? (
          <div
            className={cn(
              "flex min-h-0 min-w-0 flex-col",
              splitHorizontally ? "lg:col-span-5" : "",
            )}
            style={splitHorizontally ? { height: splitContainerHeightPx } : undefined}
          >
            <HourlyCalendarPanel
              date={date}
              units={floor.units}
              windowHighlight={windowHighlight}
              selectedUnitId={selectedUnitId}
              onSelectUnit={onSelectUnitRow}
              onClearSelection={() => onSelectUnitPlan(null)}
              emptyWhenNoSelection={splitHorizontally}
              emptyHint={
                hasTimeWindow
                  ? "No rooms free for the selected window on this floor."
                  : undefined
              }
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function ViewModeToggle({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (next: ViewMode) => void;
}) {
  const options: { value: ViewMode; label: string; hint: string }[] = [
    { value: "split", label: "Both", hint: "Plan and calendar side-by-side" },
    { value: "plan", label: "Plan", hint: "Floor plan only" },
    { value: "calendar", label: "Calendar", hint: "Hourly calendar only" },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="View mode"
      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white p-1"
    >
      <Eye className="ml-1 size-3.5 text-stone-400" aria-hidden />
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            role="radio"
            aria-checked={active}
            type="button"
            className={cn(
              "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
              active
                ? "bg-[#E7AE59] text-white shadow-sm"
                : "text-stone-600 hover:bg-stone-100 hover:text-stone-900",
            )}
            title={opt.hint}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

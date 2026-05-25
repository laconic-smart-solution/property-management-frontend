import { useMemo, useId, useState, type CSSProperties, type ReactNode } from "react";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Filter,
  LayoutGrid,
  Search,
  Users,
  Wrench,
  XCircle,
} from "lucide-react";
import { Button, Input, cn } from "@repo/ui";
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
/** Minimum width per hour column — keeps labels readable; timeline scrolls horizontally when needed. */
const HOUR_COL_MIN_PX = 52;
const TIMELINE_MIN_WIDTH_PX = HOURS.length * HOUR_COL_MIN_PX;
const ROOM_LABEL_WIDTH_PX = 160;
const CALENDAR_ROW_GAP_PX = 12;
const CALENDAR_ROW_MIN_WIDTH_PX =
  ROOM_LABEL_WIDTH_PX + CALENDAR_ROW_GAP_PX + TIMELINE_MIN_WIDTH_PX;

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

/** Normalize API time strings to HH:mm for display. */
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

const timelineGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: `repeat(${HOURS.length}, minmax(${HOUR_COL_MIN_PX}px, 1fr))`,
  minWidth: TIMELINE_MIN_WIDTH_PX,
};

function TimelineHourGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid w-full" style={timelineGridStyle} role="presentation">
      {children}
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

function UnitTile({
  unit,
  onClick,
  selected,
}: {
  unit: AvailabilityUnitDto;
  onClick: () => void;
  selected: boolean;
}) {
  const meta = STATE_META[unit.availabilityState] ?? STATE_META.AVAILABLE;
  const aspectRatio =
    unit.width && unit.length && unit.width > 0 && unit.length > 0
      ? unit.width / unit.length
      : 1;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative flex flex-col justify-between rounded-lg border ${meta.bg} px-2.5 py-2 text-left transition-all hover:shadow-md focus:outline-none ${
        selected
          ? "border-[#E7AE59] ring-2 ring-[#E7AE59]/40"
          : "border-stone-200 hover:border-stone-300"
      }`}
      style={{ minHeight: 84, aspectRatio: aspectRatio > 0.3 && aspectRatio < 4 ? aspectRatio : 1 }}
    >
      <div className="flex items-start justify-between gap-1">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-stone-900">
            {unit.code || unit.name || `#${unit.unitId}`}
          </p>
          {unit.unitType ? (
            <p className="truncate text-[10px] text-stone-500">{unit.unitType}</p>
          ) : null}
        </div>
        <span className={`mt-0.5 size-2 rounded-full ${meta.dot}`} />
      </div>
      <div className="mt-1 flex items-center justify-between gap-1">
        <span className={`text-[10px] font-medium ${meta.text}`}>{meta.label}</span>
        {unit.bookings.length > 0 ? (
          <span className="rounded-full bg-white/60 px-1.5 py-0.5 text-[10px] font-medium text-stone-700">
            {unit.bookings.length} slot{unit.bookings.length === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>
    </button>
  );
}

function UnitTimelineRow({
  unit,
  stickyRoomLabel = false,
}: {
  unit: AvailabilityUnitDto;
  stickyRoomLabel?: boolean;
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

  return (
    <div
      className="flex items-center gap-3 border-b border-stone-100 py-2 last:border-b-0"
      style={{ minWidth: CALENDAR_ROW_MIN_WIDTH_PX }}
    >
      <div
        className={cn(
          "w-40 shrink-0",
          stickyRoomLabel &&
            "sticky left-0 z-10 border-r border-stone-100 bg-white py-0.5 pr-2 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.06)]",
        )}
      >
        <p className="truncate text-sm font-semibold text-stone-900">
          {unit.code || unit.name || `#${unit.unitId}`}
        </p>
        <p className={`truncate text-[10px] font-medium ${meta.text}`}>{meta.label}</p>
      </div>
      <div
        className="relative h-10 shrink-0 overflow-hidden rounded-md border border-stone-200 bg-stone-50"
        style={{ width: TIMELINE_MIN_WIDTH_PX }}
      >
        <div className="pointer-events-none absolute inset-0">
          <TimelineHourGrid>
            {HOURS.map((h, i) => (
              <div
                key={h}
                className={`h-full ${i < HOURS.length - 1 ? "border-r border-dashed border-stone-200/80" : ""}`}
              />
            ))}
          </TimelineHourGrid>
        </div>
        {unit.availabilityState === "OCCUPIED" || unit.availabilityState === "MAINTENANCE" ? (
          <div
            className={`absolute inset-y-1 inset-x-1 rounded ${meta.bg} ring-1 ${meta.ring}`}
          />
        ) : null}
        {segments.length === 0 && unit.availabilityState === "AVAILABLE" ? (
          <div className="absolute inset-y-1.5 inset-x-1.5 flex items-center justify-center rounded text-[10px] font-medium text-emerald-700">
            Open all day
          </div>
        ) : null}
        {segments.map((seg, idx) => {
          const label = seg.timeRange?.display ?? "Booked";
          const tip = [
            seg.booking.bookingReference ?? "Booking",
            seg.booking.customerName ?? "",
            label,
          ]
            .filter(Boolean)
            .join(" · ");
          return (
            <div
              key={`${seg.booking.bookingId ?? "b"}-${idx}`}
              className="absolute top-1 bottom-1 flex items-center justify-center overflow-hidden rounded bg-amber-300/90 px-1 text-[10px] font-semibold text-amber-950 ring-1 ring-amber-500/60"
              style={{ left: `${seg.left}%`, width: `${Math.max(seg.width, 2.5)}%` }}
              title={tip}
              aria-label={seg.timeRange?.ariaLabel ?? tip}
            >
              {seg.width >= 8 ? (
                <span className="truncate px-0.5 tabular-nums">{label}</span>
              ) : (
                <span className="sr-only">{label}</span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CalendarHeader({ stickyRoomLabel = false }: { stickyRoomLabel?: boolean }) {
  return (
    <div
      className="flex items-end gap-3 border-b border-stone-200 bg-white pb-2"
      style={{ minWidth: CALENDAR_ROW_MIN_WIDTH_PX }}
    >
      <div
        className={cn(
          "w-40 shrink-0 pb-0.5 text-[11px] font-medium uppercase tracking-wide text-stone-400",
          stickyRoomLabel &&
            "sticky left-0 z-20 border-r border-stone-100 bg-white pr-2 shadow-[4px_0_8px_-4px_rgba(0,0,0,0.06)]",
        )}
      >
        Room
      </div>
      <div className="shrink-0" style={{ width: TIMELINE_MIN_WIDTH_PX }}>
        <TimelineHourGrid>
          {HOURS.map((h, i) => (
            <div
              key={h}
              className={`pb-0.5 ${i < HOURS.length - 1 ? "border-r border-stone-200" : ""}`}
            >
              <span className="block text-center text-[10px] font-medium tabular-nums leading-tight text-stone-500">
                {formatHour(h)}
              </span>
            </div>
          ))}
        </TimelineHourGrid>
      </div>
    </div>
  );
}

function HourlyCalendarPanel({
  date,
  units,
}: {
  date: string;
  units: AvailabilityUnitDto[];
}) {
  const titleId = useId();
  const hintId = useId();

  return (
    <div className="rounded-lg border border-stone-200 bg-white p-3">
      <p
        id={titleId}
        className="mb-2 text-[11px] font-medium uppercase tracking-wide text-stone-500"
      >
        Hourly calendar — {date}
      </p>
      <p id={hintId} className="sr-only">
        Scroll sideways to see all hours from {formatHour(TIMELINE_START_HOUR)} to{" "}
        {formatHour(TIMELINE_END_HOUR)}. Room names stay fixed on the left while scrolling.
      </p>
      <div
        className="overflow-x-auto overscroll-x-contain rounded-md border border-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E7AE59]/50"
        tabIndex={0}
        role="region"
        aria-labelledby={titleId}
        aria-describedby={hintId}
      >
        <div>
          <CalendarHeader stickyRoomLabel />
          <div className="mt-1">
            {units.map((unit) => (
              <UnitTimelineRow key={unit.unitId} unit={unit} stickyRoomLabel />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RoomAvailabilityPage() {
  const [date, setDate] = useState<string>(todayIso());
  const [projectId, setProjectId] = useState<string>("");
  const [buildingId, setBuildingId] = useState<string>("");
  const [floorId, setFloorId] = useState<string>("");
  const [status, setStatus] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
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

  const filteredBuildings = useMemo<AvailabilityBuildingDto[]>(() => {
    const term = search.trim().toLowerCase();
    if (!term) return buildings;
    return buildings
      .map((b) => ({
        ...b,
        floors: b.floors
          .map((f) => ({
            ...f,
            units: f.units.filter((u) => {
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
              return haystack.includes(term);
            }),
          }))
          .filter((f) => f.units.length > 0),
      }))
      .filter((b) => b.floors.length > 0);
  }, [buildings, search]);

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
  }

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
              />
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={resetFilters}>
            <Filter className="mr-1.5 size-3.5" /> Reset
          </Button>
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
            Try resetting filters or picking a different date.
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

          {building.floors.map((floor) => (
            <div key={floor.floorId} className="border-b border-stone-100 last:border-b-0">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2">
                <div className="flex items-center gap-2">
                  <LayoutGrid className="size-3.5 text-stone-400" />
                  <p className="text-sm font-medium text-stone-800">{floor.floorName}</p>
                  <span className="text-[11px] text-stone-400">
                    {floor.totalUnits} room{floor.totalUnits === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              {/* Floor plan + calendar in one row */}
              <div className="grid grid-cols-1 gap-3 px-4 pb-4 lg:grid-cols-2">
                {/* Floor plan */}
                <div className="min-w-0 rounded-lg border border-stone-200 bg-stone-50/40 p-3">
                  <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-stone-500">
                    Floor plan
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                    {floor.units.map((unit) => (
                      <UnitTile
                        key={unit.unitId}
                        unit={unit}
                        selected={selectedUnitId === unit.unitId}
                        onClick={() =>
                          setSelectedUnitId((prev) => (prev === unit.unitId ? null : unit.unitId))
                        }
                      />
                    ))}
                  </div>
                </div>

                {/* Calendar / timeline — one horizontal scroll; page scrolls vertically */}
                <div className="min-w-0">
                  <HourlyCalendarPanel date={date} units={floor.units} />
                </div>
              </div>
            </div>
          ))}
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

          {selectedDetail.unit.bookings.length > 0 ? (
            <div className="mt-3 rounded-md border border-stone-200 bg-white p-3">
              <p className="mb-3 text-[11px] font-medium uppercase tracking-wide text-stone-500">
                Bookings on {date}
              </p>
              <ul className="space-y-2" role="list">
                {selectedDetail.unit.bookings.map((b, i) => (
                  <li
                    key={`${b.bookingId ?? "b"}-${i}`}
                    className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50/80 p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <BookingTimeRange
                      startTime={b.startTime}
                      endTime={b.endTime}
                      dateIso={date}
                    />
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
          ) : (
            <p className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
              No bookings on this date — room is open for booking.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}

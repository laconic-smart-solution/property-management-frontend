import { useEffect, useMemo, useState } from "react";
import { bookingService, type CustomerBooking } from "@repo/booking-reservation";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  cn,
} from "@repo/ui";
import { CalendarCheck2, CalendarDays, Home, Tag, Users } from "lucide-react";
import { AVAILABILITY_PLAN_STYLES } from "../room-availability-floor-plan/availability-plan-styles";
import type { FloorPlanRoom } from "./floor-plan-rooms";
import { RoomMonthCalendar } from "./RoomMonthCalendar";
import {
  ROOM_DRAWER_TAB_LABEL,
  daysInMonth,
  tabsForRoom,
  toIsoDate,
  unitDisplayName,
  type RoomDrawerTab,
} from "./room-availability-display.utils";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unit: FloorPlanRoom | null;
  planDate: string;
};

function money(amount: number | null | undefined, currency = "THB") {
  if (amount == null || Number.isNaN(amount)) return "—";
  try {
    return new Intl.NumberFormat("en-TH", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function RoomAvailabilityDrawer({ open, onOpenChange, unit, planDate }: Props) {
  const plan = parseIso(planDate);
  const [year, setYear] = useState(plan.year);
  const [month, setMonth] = useState(plan.month);
  const [selectedDay, setSelectedDay] = useState(plan.day);
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);
  const [bookingsError, setBookingsError] = useState<string | null>(null);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  useEffect(() => {
    if (!open || !unit) return;
    const next = parseIso(planDate);
    setYear(next.year);
    setMonth(next.month);
    setSelectedDay(next.day);
  }, [open, unit?.key, planDate, unit]);

  const selectedIso = toIsoDate(year, month, selectedDay);

  useEffect(() => {
    if (!open || unit?.unitId == null) {
      setBookings([]);
      return;
    }
    let active = true;
    setBookingsLoading(true);
    setBookingsError(null);
    void bookingService
      .pageCustomerBookings({
        pageNumber: 1,
        pageSize: 50,
        sortBy: "id",
        sortOrder: "DESC",
        filter: { prtyUnitId: unit.unitId },
      })
      .then((page) => {
        if (!active) return;
        setBookings(page.data);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setBookings([]);
        setBookingsError(err instanceof Error ? err.message : "Could not load bookings");
      })
      .finally(() => {
        if (active) setBookingsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [open, unit?.unitId, unit]);

  const markedIsoDates = useMemo(() => {
    const set = new Set<string>();
    for (const row of bookings) {
      const day = row.booking_date?.slice(0, 10);
      if (day) set.add(day);
    }
    return set;
  }, [bookings]);

  const dayBookings = useMemo(
    () => bookings.filter((row) => row.booking_date?.slice(0, 10) === selectedIso),
    [bookings, selectedIso],
  );

  const tabs = unit ? tabsForRoom(unit) : [];
  const [tab, setTab] = useState<RoomDrawerTab>("info");

  useEffect(() => {
    if (tabs.length === 0) return;
    if (!tabs.includes(tab)) setTab(tabs[0]!);
  }, [tabs, tab]);

  function handleYearMonth(nextYear: number, nextMonth: number) {
    setYear(nextYear);
    setMonth(nextMonth);
    setSelectedDay((day) => Math.min(day, daysInMonth(nextYear, nextMonth)));
  }

  const stateMeta = unit
    ? (AVAILABILITY_PLAN_STYLES[unit.status] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE)
    : null;

  return (
    <Drawer open={open} onOpenChange={onOpenChange} direction="right">
      <DrawerContent className="w-[75vw] max-w-none overflow-hidden bg-card">
        <DrawerHeader className="shrink-0">
          <DrawerTitle>{unit ? unitDisplayName(unit) : "Room"}</DrawerTitle>
          <DrawerDescription>
            {unit?.code ? `${unit.code} · ` : ""}
            {stateMeta?.label ?? "Room"}
            {unit?.unitTypeName ? ` · ${unit.unitTypeName}` : ""}
          </DrawerDescription>
        </DrawerHeader>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden p-4 lg:grid-cols-2">
          <section className="flex min-h-0 min-w-0 flex-col rounded-xl border border-border bg-background p-3">
            <p className="mb-2 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Calendar
            </p>
            <RoomMonthCalendar
              year={year}
              month={month}
              selectedDay={selectedDay}
              markedIsoDates={markedIsoDates}
              onYearMonthChange={handleYearMonth}
              onSelectDay={setSelectedDay}
            />
          </section>

          <section className="flex min-h-0 min-w-0 flex-col rounded-xl border border-border bg-background p-3">
            <p className="mb-2 shrink-0 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Details
            </p>
            {unit && tabs.length > 0 ? (
              <Tabs
                value={tab}
                onValueChange={(value) => setTab(value as RoomDrawerTab)}
                className="flex min-h-0 flex-1 flex-col"
              >
                <TabsList className="h-auto w-full shrink-0 flex-wrap justify-start gap-1">
                  {tabs.map((id) => (
                    <TabsTrigger key={id} value={id} className="text-xs">
                      {ROOM_DRAWER_TAB_LABEL[id]}
                    </TabsTrigger>
                  ))}
                </TabsList>
                {tabs.map((id) => (
                  <TabsContent key={id} value={id} className="mt-3 min-h-0 flex-1 overflow-y-auto">
                    <RoomTabBody
                      tab={id}
                      unit={unit}
                      date={selectedIso}
                      dateLabel={formatLongDate(selectedIso)}
                      statusLabel={stateMeta?.label ?? unit.status}
                      bookings={dayBookings}
                      allBookings={bookings}
                      bookingsLoading={bookingsLoading}
                      bookingsError={bookingsError}
                    />
                  </TabsContent>
                ))}
              </Tabs>
            ) : (
              <p className="text-sm text-muted-foreground">No details for this room.</p>
            )}
          </section>
        </div>
      </DrawerContent>
    </Drawer>
  );
}

function parseIso(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const now = new Date();
  return {
    year: y || now.getFullYear(),
    month: (m || now.getMonth() + 1) - 1,
    day: d || now.getDate(),
  };
}

function formatLongDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function RoomTabBody({
  tab,
  unit,
  date,
  dateLabel,
  statusLabel,
  bookings,
  allBookings,
  bookingsLoading,
  bookingsError,
}: {
  tab: RoomDrawerTab;
  unit: FloorPlanRoom;
  date: string;
  dateLabel: string;
  statusLabel: string;
  bookings: CustomerBooking[];
  allBookings: CustomerBooking[];
  bookingsLoading: boolean;
  bookingsError: string | null;
}) {
  if (tab === "info") {
    const style = AVAILABILITY_PLAN_STYLES[unit.status] ?? AVAILABILITY_PLAN_STYLES.AVAILABLE;
    return (
      <div className="space-y-3">
        <div
          className="rounded-2xl border p-4"
          style={{ background: style.fill, borderColor: style.stroke }}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-lg font-semibold leading-tight" style={{ color: style.text }}>
                {unit.code || "—"}
              </p>
              <p className="mt-0.5 truncate text-sm" style={{ color: style.text, opacity: 0.85 }}>
                {unitDisplayName(unit)}
              </p>
              {unit.unitTypeName ? (
                <p className="mt-1 inline-flex items-center gap-1 text-xs" style={{ color: style.text }}>
                  <Tag className="size-3" aria-hidden />
                  {unit.unitTypeName}
                </p>
              ) : null}
            </div>
            <span
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
              style={{ background: "color-mix(in srgb, currentColor 12%, white)", color: style.text }}
            >
              <span className="size-1.5 rounded-full" style={{ background: style.dot }} />
              {statusLabel}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <FactChip icon={Users} label="Capacity" value={unit.capacity != null ? String(unit.capacity) : "—"} />
          <FactChip icon={CalendarCheck2} label="Bookable" value={unit.bookable ? "Yes" : "No"} />
          <FactChip icon={Home} label="Rentable" value={unit.rentable ? "Yes" : "No"} />
        </div>

        {unit.pricePerMonth != null ? (
          <div className="rounded-xl border border-border bg-card px-4 py-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Monthly rate
            </p>
            <p className="mt-1 text-xl font-semibold tabular-nums text-foreground">
              {money(unit.pricePerMonth)}
            </p>
          </div>
        ) : null}

        <div className="rounded-xl border border-border bg-muted/40 px-4 py-3">
          <div className="flex items-center gap-2 text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden />
            <p className="text-[11px] font-medium uppercase tracking-wide">{dateLabel}</p>
          </div>
          <p className="mt-1.5 text-sm font-medium text-foreground">
            {bookings.length === 0
              ? "Nothing booked on this date"
              : `${bookings.length} booking${bookings.length === 1 ? "" : "s"}`}
          </p>
        </div>
      </div>
    );
  }

  if (tab === "bookings") {
    return (
      <div className="space-y-3">
        {bookingsLoading ? <p className="text-xs text-muted-foreground">Loading bookings…</p> : null}
        {bookingsError ? <p className="text-xs text-destructive">{bookingsError}</p> : null}
        {bookings.length > 0 ? (
          <ul className="space-y-2">
            {bookings.map((row) => (
              <li key={row.id} className="rounded-lg border border-border p-3">
                <p className="text-sm font-semibold text-foreground">{row.customer_name ?? "Guest"}</p>
                <p className="text-xs text-muted-foreground">
                  {row.booking_reference} · {row.status}
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {row.slots?.length ? row.slots.join(", ") : "Timed slots not listed"}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyLine text={`No bookings on ${date}.`} />
        )}
      </div>
    );
  }

  if (tab === "contract") {
    return unit.status === "OCCUPIED" || unit.rentable ? (
      <div className="space-y-2 rounded-lg border border-border p-3">
        <p className="text-sm font-semibold text-foreground">Rental unit</p>
        <p className="text-xs text-muted-foreground">
          This space is set up for rental. Open Rental Service to view the linked contract.
        </p>
        {unit.pricePerMonth != null ? (
          <p className="text-sm text-foreground">Monthly rate {money(unit.pricePerMonth)}</p>
        ) : null}
      </div>
    ) : (
      <EmptyLine text="No rental contract is attached to this room." />
    );
  }

  if (tab === "user") {
    const unique = [...new Set(allBookings.map((b) => b.customer_name).filter(Boolean))] as string[];
    if (unique.length === 0) {
      return <EmptyLine text="No tenant or guest is linked for this date." />;
    }
    return (
      <ul className="space-y-2">
        {unique.map((name) => (
          <li key={name} className="rounded-lg border border-border p-3 text-sm font-medium text-foreground">
            {name}
          </li>
        ))}
      </ul>
    );
  }

  if (tab === "payment") {
    const dayTotal = bookings.reduce((sum, row) => sum + (row.total_price || 0), 0);
    return (
      <div className="space-y-3">
        <div className="rounded-lg border border-border p-3">
          <p className="text-xs text-muted-foreground">Booking charges on this date</p>
          <p className="mt-1 text-lg font-semibold text-foreground">{money(dayTotal)}</p>
        </div>
        {unit.pricePerMonth != null ? (
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Listed monthly rent</p>
            <p className="mt-1 text-sm font-medium text-foreground">{money(unit.pricePerMonth)}</p>
          </div>
        ) : null}
        {bookings.length === 0 && unit.pricePerMonth == null ? (
          <EmptyLine text="No payment records for this room on the selected date." />
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-lg border p-3",
        unit.status === "MAINTENANCE" ? "border-rose-200 bg-rose-50/70" : "border-border",
      )}
    >
      <p className="text-sm font-semibold text-foreground">
        {unit.status === "MAINTENANCE" ? "Room is under maintenance" : "No maintenance hold"}
      </p>
    </div>
  );
}

function FactChip({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        <Icon className="size-3" aria-hidden />
        {label}
      </p>
      <p className="mt-1 truncate text-sm font-semibold text-foreground">{value}</p>
    </div>
  );
}

function EmptyLine({ text }: { text: string }) {
  return <p className="text-sm text-muted-foreground">{text}</p>;
}

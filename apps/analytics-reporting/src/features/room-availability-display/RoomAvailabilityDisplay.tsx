import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Box,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Eye,
  FileText,
  LayoutGrid,
  PanelRightClose,
  PanelRightOpen,
  Sparkles,
  Square,
  Users,
  Wrench,
} from "lucide-react";
import { Button, cn } from "@repo/ui";
import {
  CustomerBookingFormDialog,
  bookingService,
  type CustomerBooking,
} from "@repo/booking-reservation";
import { lilyContractClient } from "../../shared/api/lily-contract-client";
import { CustomerRentFormDialog } from "./CustomerRentFormDialog";
import { AVAILABILITY_PLAN_STYLES } from "../room-availability-floor-plan/availability-plan-styles";
import { parseFloorLayout } from "../room-availability-floor-plan/lib/parse-floor-layout";
import {
  BuildingHierarchyCombobox,
  FloorHierarchyCombobox,
  ProjectHierarchyCombobox,
  type HierarchyOption,
} from "./HierarchySearchCombobox";
import { FloorPlanCanvas } from "./FloorPlanCanvas";
import { FloorPlanIsoCanvas } from "./FloorPlanIsoCanvas";
import { roomsFromFloorLayout, type FloorPlanRoom } from "./floor-plan-rooms";
import { RoomAvailabilityDrawer } from "./RoomAvailabilityDrawer";
import { RoomMonthCalendar } from "./RoomMonthCalendar";
import {
  FLOOR_PLAN_STATUS_ORDER,
  daysInMonth,
  toIsoDate,
  unitDisplayName,
} from "./room-availability-display.utils";
import {
  usePrtyBuildingsInfiniteSearch,
  usePrtyFloorLayout,
  usePrtyFloorUnits,
  usePrtyFloorsInfiniteSearch,
  usePrtyProjectsInfiniteSearch,
} from "./use-prty-hierarchy";

type Props = {
  className?: string;
  height?: number;
  /** When set, room clicks call this instead of opening the staff drawer. */
  onSelectRoom?: (room: FloorPlanRoom) => void;
  defaultPlanView?: "2d" | "3d";
  showCalendar?: boolean;
};

export function RoomAvailabilityDisplay({
  className,
  height,
  onSelectRoom,
  defaultPlanView = "2d",
  showCalendar = true,
}: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState(now.getDate());
  const date = toIsoDate(year, month, selectedDay);
  const [project, setProject] = useState<HierarchyOption | null>(null);
  const [building, setBuilding] = useState<HierarchyOption | null>(null);
  const [floor, setFloor] = useState<HierarchyOption | null>(null);
  const [selected, setSelected] = useState<FloorPlanRoom | null>(null);
  const [calendarCollapsed, setCalendarCollapsed] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [createBookingOpen, setCreateBookingOpen] = useState(false);
  const [rentNowOpen, setRentNowOpen] = useState(false);
  const [planView, setPlanView] = useState<"2d" | "3d">(defaultPlanView);

  const projectsQuery = usePrtyProjectsInfiniteSearch("", true);
  const buildingsQuery = usePrtyBuildingsInfiniteSearch(project?.id ?? null, "", Boolean(project));
  const floorsQuery = usePrtyFloorsInfiniteSearch(building?.id ?? null, "", Boolean(building));

  useEffect(() => {
    if (project) return;
    const row = projectsQuery.data?.pages[0]?.data[0];
    if (row?.id == null) return;
    setProject({ id: row.id, label: row.name?.trim() || `Project #${row.id}` });
  }, [project, projectsQuery.data]);

  useEffect(() => {
    if (!project || building) return;
    const row = buildingsQuery.data?.pages[0]?.data[0];
    if (row?.id == null) return;
    setBuilding({
      id: row.id,
      label: row.name?.trim() || row.code?.trim() || `Building #${row.id}`,
    });
  }, [project, building, buildingsQuery.data]);

  useEffect(() => {
    if (!building || floor) return;
    const row = floorsQuery.data?.pages[0]?.data[0];
    if (row?.id == null) return;
    setFloor({
      id: row.id,
      label:
        row.displayName?.trim() ||
        (row.floorNumber != null ? `Floor ${row.floorNumber}` : `Floor #${row.id}`),
    });
  }, [building, floor, floorsQuery.data]);

  type PropertyBookingSchedule = {
    id: number;
    unitId: number;
    unitName?: string;
    unitCode?: string;
    scheduleDate?: string;
    startTime?: string;
    endTime?: string;
    isFullDay?: boolean;
    priceThb?: number;
    status?: string;
  };

  type PropertyBookingItem = {
    id: number;
    bookingType: "BOOKING_CONTRACT" | "RENTAL_CONTRACT" | "HOLDING_DEPOSIT";
    bookingReference?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    unitId?: number;
    unitName?: string;
    unitCode?: string;
    schedules?: PropertyBookingSchedule[];
  };

  const [propertyBookings, setPropertyBookings] = useState<PropertyBookingItem[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const handleBookingChanged = () => {
      setRefreshKey((k) => k + 1);
    };
    window.addEventListener("property-booking-changed", handleBookingChanged);
    return () => {
      window.removeEventListener("property-booking-changed", handleBookingChanged);
    };
  }, []);

  useEffect(() => {
    let active = true;

    const monthStart = toIsoDate(year, month, 1);
    const lastDay = daysInMonth(year, month);
    const monthEnd = toIsoDate(year, month, lastDay);

    const params = new URLSearchParams();
    if (floor?.id) {
      params.set("floorId", String(floor.id));
    }
    params.set("from", monthStart);
    params.set("to", monthEnd);

    // Fetch exclusively from the unified Master Reservation table (PropertyBooking) with floor and month filters
    void lilyContractClient
      .get<{ data?: PropertyBookingItem[] }>(`/property-bookings?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setPropertyBookings(res.data?.data || []);
      })
      .catch(() => {
        if (!active) return;
        setPropertyBookings([]);
      });

    return () => {
      active = false;
    };
  }, [floor?.id, year, month, refreshKey]);

  // Orange dots on calendar: ONLY dates on which short-term bookings exist
  const floorMarkedDates = useMemo(() => {
    const dates = new Set<string>();
    for (const b of propertyBookings) {
      if (b.status === "CANCELLED") continue;
      if (b.bookingType === "BOOKING_CONTRACT" && b.schedules) {
        for (const s of b.schedules) {
          if (s.status !== "CANCELLED" && s.scheduleDate) {
            const d = s.scheduleDate.slice(0, 10);
            if (d) dates.add(d);
          }
        }
      }
    }
    return dates;
  }, [propertyBookings]);

  // Active leased / held unit IDs on the selected date (Blue -> OCCUPIED)
  const rentedUnitIdsOnDate = useMemo(() => {
    const ids = new Set<number>();
    for (const b of propertyBookings) {
      if (b.status !== "ACTIVE") continue;
      if (b.bookingType === "RENTAL_CONTRACT" || b.bookingType === "HOLDING_DEPOSIT") {
        const start = b.startDate?.slice(0, 10);
        const end = b.endDate?.slice(0, 10);
        const isInRange = (!start || start <= date) && (!end || date <= end);
        if (isInRange && b.unitId != null) {
          ids.add(Number(b.unitId));
        }
      }
    }
    return ids;
  }, [propertyBookings, date]);

  // Booked unit IDs on the selected date (Orange -> BOOKED)
  const bookedUnitIdsOnDate = useMemo(() => {
    const ids = new Set<number>();
    for (const b of propertyBookings) {
      if (b.status === "CANCELLED") continue;
      if (b.bookingType === "BOOKING_CONTRACT" && b.schedules) {
        for (const s of b.schedules) {
          if (s.status !== "CANCELLED" && s.scheduleDate?.slice(0, 10) === date && s.unitId != null) {
            ids.add(Number(s.unitId));
          }
        }
      }
    }
    return ids;
  }, [propertyBookings, date]);

  const floorQuery = usePrtyFloorLayout(floor?.id ?? null);
  const floorUnitsQuery = usePrtyFloorUnits(floor?.id ?? null, refreshKey);
  const layout = useMemo(
    () => parseFloorLayout(floorQuery.data?.layout),
    [floorQuery.data?.layout],
  );
  const rooms = useMemo(
    () =>
      layout
        ? roomsFromFloorLayout(
            layout,
            date,
            bookedUnitIdsOnDate,
            rentedUnitIdsOnDate,
            floorUnitsQuery.data,
          )
        : [],
    [layout, date, bookedUnitIdsOnDate, rentedUnitIdsOnDate, floorUnitsQuery.data],
  );

  // Update selected room status when date changes
  const activeSelectedRoom = useMemo(() => {
    if (!selected) return null;
    return rooms.find((r) => r.key === selected.key) ?? selected;
  }, [rooms, selected]);

  const isOccupied = activeSelectedRoom?.status === "OCCUPIED";
  const isMaintenance = activeSelectedRoom?.status === "MAINTENANCE";
  const isBookedOnDate = activeSelectedRoom?.status === "BOOKED";
  const isDisabled = activeSelectedRoom?.status === "DISABLED";
  const isOnHold = activeSelectedRoom?.status === "ON_HOLD";
  const isPaymentPending = false;

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
  };

  function selectRoom(room: FloorPlanRoom) {
    if (room.isFacility) return;
    setSelected(room);
    if (onSelectRoom) {
      onSelectRoom(room);
      return;
    }
    setDrawerOpen(true);
  }

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-3 overflow-hidden", className)}>
      <div className="flex justify-between">
      <div className="flex shrink-0 flex-wrap gap-2">
        <ProjectHierarchyCombobox
          value={project}
          onChange={(next) => {
            setProject(next);
            setBuilding(null);
            setFloor(null);
            setSelected(null);
          }}
        />
        <BuildingHierarchyCombobox
          projectId={project?.id ?? null}
          value={building}
          onChange={(next) => {
            setBuilding(next);
            setFloor(null);
            setSelected(null);
          }}
        />
        <FloorHierarchyCombobox
          buildingId={building?.id ?? null}
          value={floor}
          onChange={(next) => {
            setFloor(next);
            setSelected(null);
          }}
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium",
              planView === "2d" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={planView === "2d"}
            onClick={() => setPlanView("2d")}
          >
            <Square className="size-3" aria-hidden />
            2D
          </button>
          <button
            type="button"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium",
              planView === "3d" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
            aria-pressed={planView === "3d"}
            onClick={() => setPlanView("3d")}
          >
            <Box className="size-3" aria-hidden />
            3D
          </button>
        </div>
        {FLOOR_PLAN_STATUS_ORDER.map((state) => {
          const style = AVAILABILITY_PLAN_STYLES[state];
          return (
            <span
              key={state}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground"
            >
              <span className="size-2 rounded-full" style={{ background: style.dot }} />
              {style.label}
            </span>
          );
        })}
        {showCalendar && sidebarCollapsed && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setSidebarCollapsed(false)}
            className="ml-auto h-7 gap-1.5 px-2.5 text-xs font-semibold shadow-xs"
          >
            <PanelRightOpen className="size-3.5 text-primary" />
            <span>Show Calendar ({formatShortDate(date)})</span>
          </Button>
        )}
      </div>
      </div>

      <div
        className="flex min-h-0 w-full flex-1 gap-3.5 overflow-hidden"
        style={height != null ? { height } : undefined}
      >
        {/* Left Section: Floor Plan Viewport (70% width, or 100% if sidebar collapsed) */}
        <div
          className={cn(
            "min-h-0 min-w-0 transition-all duration-300",
            !showCalendar || sidebarCollapsed
              ? "h-full min-h-0 flex-1 w-full basis-full"
              : "min-h-0 flex-[7] basis-[70%] w-[70%]",
          )}
        >
          {!floor ? (
            <EmptyBoard
              title="Select a floor to see the plan"
              body="Project, building, and floor default to the first option. Change them from the dropdowns."
            />
          ) : floorQuery.isLoading ? (
            <div className="flex h-full items-center justify-center rounded-xl border border-border bg-muted/30">
              <p className="text-sm text-muted-foreground">Loading floor plan…</p>
            </div>
          ) : floorQuery.error ? (
            <EmptyBoard
              title={floorQuery.error instanceof Error ? floorQuery.error.message : "Could not load floor plan"}
            />
          ) : !layout ? (
            <EmptyBoard
              title="No floor plan on file"
              body={
                onSelectRoom
                  ? "This floor does not have a layout yet. Try another floor from the dropdowns."
                  : "Open this floor in Property Management → Floor plan to draw the layout, then return here."
              }
            />
          ) : planView === "3d" ? (
            <FloorPlanIsoCanvas
              layout={layout}
              rooms={rooms}
              selectedKey={activeSelectedRoom?.key ?? null}
              onSelect={selectRoom}
            />
          ) : (
            <FloorPlanCanvas
              layout={layout}
              rooms={rooms}
              selectedKey={activeSelectedRoom?.key ?? null}
              onSelect={selectRoom}
            />
          )}
        </div>

        {/* Right Section: Calendar Space (30% width, collapsible) */}
        {showCalendar && !sidebarCollapsed && (
          <aside className="flex min-h-0 flex-[3] basis-[30%] w-[30%] min-w-[280px] max-w-[360px] shrink-0 flex-col rounded-xl border border-border bg-background p-3.5 transition-all duration-300">
            <div className="mb-2 shrink-0 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Calendar
                </p>
                <p className="text-sm font-semibold text-foreground">{formatBoardDate(date)}</p>
              </div>
              <div className="flex items-center gap-1">
                {calendarCollapsed && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                    7-Day Week Row
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSidebarCollapsed(true)}
                  className="flex size-7 items-center justify-center rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  title="Collapse Calendar sidebar"
                  aria-label="Collapse Calendar sidebar"
                >
                  <PanelRightClose className="size-4" />
                </button>
              </div>
            </div>

            <div className="shrink-0 pb-2 border-b border-border/70">
              <RoomMonthCalendar
                year={year}
                month={month}
                selectedDay={selectedDay}
                markedIsoDates={floorMarkedDates}
                collapsed={calendarCollapsed}
                onToggleCollapse={() => setCalendarCollapsed((prev) => !prev)}
                onYearMonthChange={(nextYear, nextMonth) => {
                  setYear(nextYear);
                  setMonth(nextMonth);
                  setSelectedDay((day) => Math.min(day, daysInMonth(nextYear, nextMonth)));
                }}
                onSelectDay={handleSelectDay}
              />
            </div>

            {/* Room Overview & Actions for Selected Room */}
            <div className="flex min-h-0 flex-1 flex-col justify-between pt-3">
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {!activeSelectedRoom ? (
                  <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/20 p-5 text-center min-h-[140px]">
                    <Sparkles className="size-7 text-muted-foreground/50 mb-2" />
                    <p className="text-xs font-semibold text-foreground">Select a Room</p>
                    <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                      Click any room on the floor plan to view details and booking status for{" "}
                      <span className="font-medium text-foreground">{formatShortDate(date)}</span>.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {/* Room Header Pill */}
                    <div className="rounded-xl border border-border bg-card p-3.5 shadow-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono text-base font-bold text-foreground">
                            {activeSelectedRoom.code || activeSelectedRoom.name}
                          </p>
                          <p className="truncate text-xs font-medium text-muted-foreground">
                            {unitDisplayName(activeSelectedRoom)}
                          </p>
                        </div>
                        {isMaintenance ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-400">
                            <Wrench className="size-3" />
                            Out of Service
                          </span>
                        ) : isOccupied ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:text-indigo-400">
                            <Building2 className="size-3" />
                            Occupied (Leased)
                          </span>
                        ) : isBookedOnDate ? (
                          isPaymentPending ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                              <AlertCircle className="size-3" />
                              Payment Pending
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                              <CalendarCheck className="size-3" />
                              Booked Today
                            </span>
                          )
                        ) : isOnHold ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2 py-0.5 text-[10px] font-bold text-orange-700 dark:text-orange-400">
                            On-hold
                          </span>
                        ) : isDisabled ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/15 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-400">
                            Disabled
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="size-3" />
                            Available
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Users className="size-3 text-muted-foreground/80" />
                          {isMaintenance
                            ? "0 Persons"
                            : activeSelectedRoom.capacity != null
                              ? `${activeSelectedRoom.capacity} Persons`
                              : isOccupied
                                ? "12 Workstations"
                                : "6 Persons"}
                        </span>
                        {activeSelectedRoom.unitTypeName && (
                          <span className="truncate">· {activeSelectedRoom.unitTypeName}</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Action Buttons */}
              <div className="mt-3 shrink-0 border-t border-border/70 pt-3 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 text-xs font-semibold h-9 border-amber-500/50 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10"
                    disabled={!activeSelectedRoom || isMaintenance || isOccupied || isDisabled || !activeSelectedRoom.rentable}
                    onClick={() => setRentNowOpen(true)}
                  >
                    <FileText className="size-3.5 mr-1.5" />
                    Rent Now
                  </Button>
                  <Button
                    variant="default"
                    className="flex-1 text-xs font-semibold h-9 shadow-xs"
                    disabled={!activeSelectedRoom || isMaintenance || isOccupied || isDisabled || !activeSelectedRoom.bookable}
                    onClick={() => setCreateBookingOpen(true)}
                  >
                    <CalendarCheck className="size-3.5 mr-1.5" />
                    Book Now
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full text-xs font-semibold h-8"
                    disabled={!activeSelectedRoom}
                    onClick={() => setDrawerOpen(true)}
                  >
                    <Eye className="size-3.5 mr-1.5" />
                    View Detail
                  </Button>
                </div>
                {isMaintenance ? (
                  <p className="text-[10px] text-rose-600 dark:text-rose-400 text-center">
                    Room is under maintenance and cannot be booked or rented.
                  </p>
                ) : isOccupied ? (
                  <p className="text-[10px] text-indigo-600 dark:text-indigo-400 text-center">
                    Room is occupied under long-term commercial lease.
                  </p>
                ) : isDisabled ? (
                  <p className="text-[10px] text-muted-foreground text-center">
                    Room is disabled.
                  </p>
                ) : !activeSelectedRoom?.bookable && !activeSelectedRoom?.rentable ? (
                  <p className="text-[10px] text-muted-foreground text-center">
                    Room is not configured for direct booking or rental.
                  </p>
                ) : null}
              </div>
            </div>
          </aside>
        )}
      </div>

      {onSelectRoom ? null : (
        <>
      <RoomAvailabilityDrawer
        open={drawerOpen && activeSelectedRoom != null}
        onOpenChange={(next) => {
          setDrawerOpen(next);
        }}
        unit={activeSelectedRoom}
        planDate={date}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
        }}
      />

      <CustomerBookingFormDialog
        open={createBookingOpen}
        onOpenChange={setCreateBookingOpen}
        initialUnit={
          activeSelectedRoom
            ? {
                id: activeSelectedRoom.unitId,
                unitId: activeSelectedRoom.unitId,
                name: activeSelectedRoom.name,
                code: activeSelectedRoom.code,
                pricePerHour: activeSelectedRoom.pricePerHour,
                pricePerDay: activeSelectedRoom.pricePerDay,
                availableFromTime: activeSelectedRoom.availableFromTime || undefined,
                availableToTime: activeSelectedRoom.availableToTime || undefined,
                isDayPass: Boolean(
                  ((activeSelectedRoom as any).isDayPass ??
                    (activeSelectedRoom as any).isDaypass) ||
                    activeSelectedRoom.code === "23-000" ||
                    activeSelectedRoom.name?.toLowerCase().includes("day pass") ||
                    activeSelectedRoom.unitTypeName?.toLowerCase().includes("day pass")
                ),
              }
            : null
        }
        initialDate={date}
        initialStartTime={activeSelectedRoom?.availableFromTime ? activeSelectedRoom.availableFromTime.slice(0, 5) : undefined}
        initialEndTime={activeSelectedRoom?.availableToTime ? activeSelectedRoom.availableToTime.slice(0, 5) : undefined}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
        }}
      />

      <CustomerRentFormDialog
        open={rentNowOpen}
        onOpenChange={setRentNowOpen}
        unit={activeSelectedRoom}
        initialDate={date}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
        }}
      />
        </>
      )}
    </div>
  );
}

function formatBoardDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatShortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function EmptyBoard({ title, body }: { title: string; body?: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
      <LayoutGrid className="size-8 text-muted-foreground/40" aria-hidden />
      <p className="text-sm font-medium text-foreground">{title}</p>
      {body ? <p className="max-w-sm text-xs text-muted-foreground">{body}</p> : null}
    </div>
  );
}


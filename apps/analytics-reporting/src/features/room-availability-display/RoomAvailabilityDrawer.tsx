import { useEffect, useMemo, useState } from "react";
import {
  bookingService,
  CustomerBookingFormDialog,
  type CustomerBooking,
} from "@repo/booking-reservation";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  cn,
} from "@repo/ui";
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
  Users,
  Wrench,
} from "lucide-react";
import type { FloorPlanRoom } from "./floor-plan-rooms";
import {
  getMockBookedRoomScenario,
  type MockBookedScenario,
} from "./room-availability-booked-mock";
import {
  toIsoDate,
  unitDisplayName,
  computeDailyScheduleTimeline,
} from "./room-availability-display.utils";

import { CustomerRentFormDialog } from "./CustomerRentFormDialog";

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

function formatShortDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export function RoomAvailabilityDrawer({ open, onOpenChange, unit, planDate }: Props) {
  const plan = parseIso(planDate);
  const [year, setYear] = useState(plan.year);
  const [month, setMonth] = useState(plan.month);
  const [selectedDay, setSelectedDay] = useState(plan.day);
  const [apiBookings, setApiBookings] = useState<CustomerBooking[]>([]);
  const [createBookingOpen, setCreateBookingOpen] = useState(false);
  const [rentNowOpen, setRentNowOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (!open || !unit) return;
    const next = parseIso(planDate);
    setYear(next.year);
    setMonth(next.month);
    setSelectedDay(next.day);
  }, [open, unit?.key, planDate, unit]);

  const selectedIso = toIsoDate(year, month, selectedDay);

  const mockScenario: MockBookedScenario = useMemo(
    () => getMockBookedRoomScenario(unit, year, month, selectedDay),
    [unit, year, month, selectedDay],
  );

  useEffect(() => {
    if (!open || unit?.unitId == null) {
      setApiBookings([]);
      return;
    }
    let active = true;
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
        setApiBookings(page.data);
      })
      .catch(() => {
        if (!active) return;
        setApiBookings([]);
      });
    return () => {
      active = false;
    };
  }, [open, unit?.unitId, unit, refreshKey]);

  const effectiveBookings = useMemo(() => {
    if (mockScenario.bookings.length > 0) {
      if (apiBookings.length === 0) return mockScenario.bookings;
      const combined = [...mockScenario.bookings];
      const dates = new Set(combined.map((b) => b.booking_date?.slice(0, 10)));
      for (const b of apiBookings) {
        const d = b.booking_date?.slice(0, 10);
        if (d && !dates.has(d)) {
          combined.push(b);
        }
      }
      return combined;
    }
    return apiBookings;
  }, [apiBookings, mockScenario.bookings]);

  const dayBookings = useMemo(
    () => effectiveBookings.filter((row) => row.booking_date?.slice(0, 10) === selectedIso),
    [effectiveBookings, selectedIso],
  );

  const isOccupied = unit?.status === "OCCUPIED" || mockScenario.isOccupied;
  const isMaintenance = unit?.status === "MAINTENANCE";
  const isBookedOnDate = dayBookings.length > 0;
  const isPaymentPending = mockScenario.isPaymentPending;
  const usersList = mockScenario.selectedDateUsers ?? [];

  const timelineSlots = useMemo(() => {
    if (isOccupied || isMaintenance || !unit) return [];
    if (dayBookings.length === 0) return [];
    return computeDailyScheduleTimeline(
      usersList.length > 0
        ? usersList.map((u) => ({
            id: u.bookingId,
            booking_reference: u.bookingRef,
            customer_name: u.name,
            company: u.company,
            customer_email: u.email,
            phone: u.phone,
            total_price: u.totalPrice,
            status: u.status,
            timeSlot: u.timeSlot,
            isPaymentPending: u.isPaymentPending,
            qrHoldRemaining: u.qrHoldRemaining,
          }))
        : dayBookings,
      9,
      23,
    );
  }, [isOccupied, isMaintenance, unit, usersList, dayBookings]);

  if (!unit) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl max-h-[92vh] overflow-hidden flex flex-col p-0 bg-background sm:rounded-2xl border border-border shadow-2xl">
          {/* Header */}
          <DialogHeader className="shrink-0 border-b border-border/70 px-6 py-4 bg-muted/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <DialogTitle className="font-mono text-2xl font-bold text-foreground">
                    {unit.code || unit.name}
                  </DialogTitle>
                  <span className="text-lg font-semibold text-muted-foreground">·</span>
                  <span className="text-lg font-semibold text-foreground">
                    {unitDisplayName(unit)}
                  </span>
                  {unit.unitTypeName ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                      <Tag className="size-3" />
                      {unit.unitTypeName}
                    </span>
                  ) : null}
                </div>

                <DialogDescription className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>Floor 23 · Ocean Tower 1 · ZenicHub</span>
                  <span>·</span>
                  <span>Date: <strong className="text-foreground">{formatLongDate(selectedIso)}</strong></span>
                </DialogDescription>
              </div>

              {/* Status Badge */}
              <div className="shrink-0">
                {isMaintenance ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-700 dark:text-rose-400 shadow-xs">
                    <Wrench className="size-3.5" />
                    Out of Service · Maintenance
                  </span>
                ) : isOccupied ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-400 shadow-xs">
                    <Building2 className="size-3.5" />
                    Long-Term Leased · Occupied
                  </span>
                ) : isBookedOnDate ? (
                  isPaymentPending ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-800 dark:text-amber-300 shadow-xs">
                      <AlertCircle className="size-3.5" />
                      Booked · Payment Pending (PromptPay QR)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-400 shadow-xs">
                      <CalendarCheck className="size-3.5" />
                      Booked on {formatShortDate(selectedIso)} · Paid
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 shadow-xs">
                    <CheckCircle2 className="size-3.5" />
                    Available on {formatShortDate(selectedIso)}
                  </span>
                )}
              </div>
            </div>
          </DialogHeader>

          {/* Dialog Body (Compact, non-duplicated, structured layout) */}
          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-6">
            {/* 1. SINGLE COMPACT SCHEDULE & USER ROSTER (Table/Row List) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {isMaintenance
                      ? "Maintenance & Work Order Dispatch"
                      : isOccupied
                        ? "Active Tenancy & Occupancy Schedule"
                        : `Daily Booking Schedule & Timeline (9:00 - 23:00)`}
                  </h3>
                </div>
                {timelineSlots.length > 0 && !isOccupied && !isMaintenance && (
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    {timelineSlots.filter((s) => s.type === "BOOKED").length} Booked · {timelineSlots.filter((s) => s.type === "FREE").length} Available
                  </span>
                )}
              </div>

              {isMaintenance ? (
                /* Compact Maintenance Row */
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/20 text-rose-700 dark:text-rose-400">
                        <Wrench className="size-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-foreground">
                            Work Order #WO-2026-0941 · HVAC Overhaul & Recertification
                          </p>
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-800 dark:text-rose-300">
                            Out of Service
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Lead Engineer: <strong className="text-foreground">{mockScenario.user.name}</strong> · {mockScenario.user.company} ({mockScenario.user.phone})
                        </p>
                      </div>
                    </div>
                    <div className="text-right sm:shrink-0 text-xs">
                      <p className="font-semibold text-rose-700 dark:text-rose-400">Est. Completion: Sep 30, 2026</p>
                      <p className="text-[11px] text-muted-foreground">Bookings disabled</p>
                    </div>
                  </div>
                </div>
              ) : isOccupied ? (
                /* Compact Dedicated Tenancy Row */
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-700 dark:text-indigo-400">
                        <Building2 className="size-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-foreground">
                            {mockScenario.user.company}
                          </p>
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:text-indigo-300">
                            24-Month Corporate Tenancy
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Primary Tenant: <strong className="text-foreground">{mockScenario.user.name}</strong> ({mockScenario.user.email} · {mockScenario.user.phone})
                        </p>
                      </div>
                    </div>
                    <div className="text-right sm:shrink-0 text-xs">
                      <p className="font-mono font-bold text-sm text-foreground">
                        {money(unit.pricePerMonth ?? 45000)} / mo
                      </p>
                      <p className="text-[11px] text-indigo-700 dark:text-indigo-400 font-medium">
                        Dedicated 24/7 Access
                      </p>
                    </div>
                  </div>
                </div>
              ) : timelineSlots.length > 0 ? (
                /* Compact Structured Booking Roster Table */
                <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
                  <div className="divide-y divide-border/60">
                    {timelineSlots.map((slot, idx) =>
                      slot.type === "BOOKED" ? (
                        <div
                          key={slot.bookingId || slot.timeSlotFormatted || idx}
                          className={cn(
                            "p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors",
                            slot.isPaymentPending
                              ? "bg-amber-500/5 hover:bg-amber-500/10"
                              : "hover:bg-muted/30",
                          )}
                        >
                          {/* Time Slot & Badge */}
                          <div className="md:w-[26%] shrink-0">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block size-2 rounded-full bg-primary" />
                              <p className="font-mono text-xs font-bold text-foreground">
                                {slot.timeSlotFormatted}
                              </p>
                              <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[9px] font-semibold text-primary">
                                Booked
                              </span>
                            </div>
                            {slot.note && (
                              <p className="text-[11px] text-muted-foreground mt-0.5 truncate pl-3.5">
                                {slot.note}
                              </p>
                            )}
                          </div>

                          {/* Customer & Company */}
                          <div className="md:w-[32%] min-w-0 flex items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                              {slot.customerName
                                .split(" ")
                                .map((p) => p[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase() || "GB"}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-foreground truncate">{slot.customerName}</p>
                              {slot.company && (
                                <p className="text-[11px] text-muted-foreground truncate">{slot.company}</p>
                              )}
                            </div>
                          </div>

                          {/* Contact & Reference */}
                          <div className="md:w-[24%] text-xs text-muted-foreground space-y-0.5">
                            {slot.customerEmail && (
                              <div className="flex items-center gap-1.5 truncate">
                                <Mail className="size-3 text-muted-foreground shrink-0" />
                                <span className="truncate text-[11px]">{slot.customerEmail}</span>
                              </div>
                            )}
                            {slot.customerPhone && (
                              <div className="flex items-center gap-1.5">
                                <Phone className="size-3 text-muted-foreground shrink-0" />
                                <span className="text-[11px]">{slot.customerPhone}</span>
                              </div>
                            )}
                            <p className="font-mono text-[10px] text-muted-foreground/80">
                              {slot.bookingRef || `#BK-${slot.bookingId}`}
                            </p>
                          </div>

                          {/* Fee & Payment Status */}
                          <div className="md:w-[18%] text-right shrink-0">
                            <p className="font-mono font-bold text-sm text-foreground">
                              {money(slot.totalPrice)}
                            </p>
                            <div className="mt-0.5">
                              {slot.isPaymentPending ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                                  <AlertCircle className="size-3" /> Fee Not Paid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                                  <CheckCircle2 className="size-3" /> Paid in Full
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* FREE / AVAILABLE SLOT */
                        <div
                          key={slot.timeSlotFormatted || idx}
                          className="p-3.5 bg-emerald-500/5 hover:bg-emerald-500/10 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-colors border-l-2 border-emerald-500"
                        >
                          {/* Time Slot & Available Badge */}
                          <div className="md:w-[26%] shrink-0">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block size-2 rounded-full bg-emerald-500" />
                              <p className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                {slot.timeSlotFormatted}
                              </p>
                              <span className="rounded bg-emerald-500/15 px-1.5 py-0.2 text-[9px] font-bold text-emerald-800 dark:text-emerald-300">
                                Free
                              </span>
                            </div>
                            <p className="text-[11px] text-emerald-600 dark:text-emerald-400/90 mt-0.5 pl-3.5 font-medium">
                              {slot.durationLabel}
                            </p>
                          </div>

                          {/* Status Message */}
                          <div className="md:w-[32%] min-w-0 flex items-center gap-2.5">
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                              <CheckCircle2 className="size-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-xs text-foreground truncate">Available Slot</p>
                              <p className="text-[11px] text-muted-foreground truncate">Open for instant reservation</p>
                            </div>
                          </div>

                          {/* Rate Info */}
                          <div className="md:w-[24%] text-xs text-muted-foreground space-y-0.5">
                            <p className="text-[11px]">Rate: <strong className="text-foreground">THB 500 / hr</strong></p>
                            <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">Ready to reserve</p>
                          </div>

                          {/* Action Button */}
                          <div className="md:w-[18%] text-right shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-7 text-xs border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 shadow-2xs"
                              onClick={() => setCreateBookingOpen(true)}
                            >
                              <CalendarCheck className="size-3 mr-1" />
                              Book Slot
                            </Button>
                          </div>
                        </div>
                      ),
                    )}
                  </div>
                </div>
              ) : (
                /* Compact Vacant Row */
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="size-5" />
                    </div>
                    <div>
                      <p className="font-bold text-sm text-foreground">
                        No bookings yet for today (Vacant)
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        This room is open and ready for instant reservation on {formatShortDate(selectedIso)}.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs font-semibold px-3 shadow-xs border-amber-500/40 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10"
                      onClick={() => setRentNowOpen(true)}
                    >
                      <FileText className="size-3.5 mr-1" />
                      Rent Now
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 text-xs font-semibold px-3 shadow-xs"
                      onClick={() => setCreateBookingOpen(true)}
                    >
                      <CalendarCheck className="size-3.5 mr-1" />
                      Book Now
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* 2. SPECIFICATIONS & AMENITIES STRIP */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Specs & Pricing */}
              <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Room Specifications & Rates
                </h3>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-muted/40 p-2">
                    <p className="text-[10px] text-muted-foreground">Capacity</p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {isMaintenance ? "0" : unit.capacity != null ? `${unit.capacity} Persons` : isOccupied ? "12 Desks" : "6 Persons"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2">
                    <p className="text-[10px] text-muted-foreground">Bookable</p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {isMaintenance ? "No" : isOccupied ? "Dedicated" : unit.bookable ? "Yes" : "No"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2">
                    <p className="text-[10px] text-muted-foreground">Rentable</p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {isMaintenance ? "No" : isOccupied ? "Leased" : unit.rentable ? "Yes" : "No"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-border/60 text-xs">
                  <div>
                    <span className="text-muted-foreground text-[11px]">Monthly Lease Rate: </span>
                    <span className="font-bold text-foreground">
                      {isMaintenance ? "—" : money(unit.pricePerMonth ?? mockScenario.contract.monthlyRent)}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[11px]">Daily Rate: </span>
                    <span className="font-bold text-foreground">
                      {isMaintenance ? "—" : money(4500)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Amenities & Inclusions */}
              <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-xs">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    {isMaintenance ? "Maintenance Scope" : "Amenities & Inclusions"}
                  </h3>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {mockScenario.amenities.map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-xs text-foreground/90">
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. AGREEMENT TERMS & ATTACHMENTS (Compact Overview) */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {isMaintenance ? "Work Order & Safety Protocol" : "Agreement & Tenancy Framework"}
                </h3>
                <span className="font-mono text-xs font-semibold text-foreground">
                  {mockScenario.contract.contractNumber}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <p className="text-[10px] text-muted-foreground">Term / Duration</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {mockScenario.contract.termMonths} Months
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Validity Period</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {mockScenario.contract.startDate} – {mockScenario.contract.endDate}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Deposit Escrow</p>
                  <p className="font-semibold text-foreground mt-0.5 truncate">
                    {mockScenario.contract.depositStatus}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-muted-foreground">Payment Frequency</p>
                  <p className="font-semibold text-foreground mt-0.5 truncate">
                    {mockScenario.contract.billingFrequency}
                  </p>
                </div>
              </div>

              {/* Attached Documents */}
              <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/60">
                <span className="text-[11px] text-muted-foreground font-medium mr-1">Documents:</span>
                {mockScenario.contract.documents.slice(0, 3).map((doc) => (
                  <div
                    key={doc.name}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border/80 bg-muted/30 px-2 py-1 text-[11px] text-foreground"
                  >
                    <FileText className="size-3 text-primary" />
                    <span className="max-w-[160px] truncate font-medium">{doc.name}</span>
                    <span className="text-[10px] text-muted-foreground">({doc.size})</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Dialog Footer */}
          <DialogFooter className="shrink-0 border-t border-border/70 px-6 py-3.5 bg-muted/20 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              {isMaintenance
                ? "🚫 Unit is under active maintenance. Booking disabled."
                : isOccupied
                  ? "ℹ️ Unit is occupied under long-term commercial tenancy."
                  : isBookedOnDate
                    ? `● ${usersList.length} reservation(s) scheduled for this room.`
                    : "✓ Unit is open and available for instant booking & rental."}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-4 text-xs font-semibold"
                onClick={() => onOpenChange(false)}
              >
                Close
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-4 text-xs font-semibold border-amber-500/50 text-amber-800 dark:text-amber-300 hover:bg-amber-500/10"
                disabled={isMaintenance || isOccupied}
                onClick={() => setRentNowOpen(true)}
              >
                <FileText className="size-3.5 mr-1.5" />
                Rent Now
              </Button>
              <Button
                variant="default"
                size="sm"
                className="h-9 px-4 text-xs font-semibold"
                disabled={isMaintenance || isOccupied}
                onClick={() => setCreateBookingOpen(true)}
              >
                <CalendarCheck className="size-3.5 mr-1.5" />
                Book Now
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Embedded Booking Modal */}
      <CustomerBookingFormDialog
        open={createBookingOpen}
        onOpenChange={setCreateBookingOpen}
        initialUnit={
          unit
            ? {
                id: unit.unitId ?? (unit as any).id,
                unitId: unit.unitId ?? (unit as any).id,
                name: unit.name,
                code: unit.code,
              }
            : null
        }
        initialDate={planDate}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
        }}
      />

      {/* Embedded Rent Now Modal */}
      <CustomerRentFormDialog
        open={rentNowOpen}
        onOpenChange={setRentNowOpen}
        unit={unit}
        initialDate={selectedIso}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
        }}
      />
    </>
  );
}

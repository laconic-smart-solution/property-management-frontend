import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CustomerBookingFormDialog,
} from "@repo/booking-reservation";
import { lilyContractClient } from "../../shared/api/lily-contract-client";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  cn,
  showToast,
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
  toIsoDate,
  unitDisplayName,
  computeDailyScheduleTimeline,
  formatMinutesToTime,
} from "./room-availability-display.utils";

import { CustomerRentFormDialog } from "./CustomerRentFormDialog";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unit: FloorPlanRoom | null;
  planDate: string;
  onSuccess?: () => void;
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

export function RoomAvailabilityDrawer({ open, onOpenChange, unit, planDate, onSuccess }: Props) {
  const plan = parseIso(planDate);
  const [year, setYear] = useState(plan.year);
  const [month, setMonth] = useState(plan.month);
  const [selectedDay, setSelectedDay] = useState(plan.day);
  type PropertyBookingSchedule = {
    id: number;
    bookingContractId?: number;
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
    bookingContractId?: number;
    customerName?: string;
    customerEmail?: string;
    bookingType: "BOOKING_CONTRACT" | "RENTAL_CONTRACT" | "HOLDING_DEPOSIT";
    bookingReference?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    totalAmountThb?: number;
    grandTotalThb?: number;
    unitId?: number;
    schedules?: PropertyBookingSchedule[];
  };

  const navigate = useNavigate();
  const [allBookings, setAllBookings] = useState<PropertyBookingItem[]>([]);
  const [createBookingOpen, setCreateBookingOpen] = useState(false);
  const [rentNowOpen, setRentNowOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [dbUnit, setDbUnit] = useState<{
    availableFromTime?: string | null;
    availableToTime?: string | null;
    pricePerHour?: number | null;
    pricePerDay?: number | null;
    pricePerMonth?: number | null;
    capacity?: number | null;
    minimumReservationTimeHours?: number | null;
    isDayPass?: boolean | null;
    rentable?: boolean | null;
    bookable?: boolean | null;
  } | null>(null);
  const [selectedBookingSlot, setSelectedBookingSlot] = useState<{ start?: string; end?: string } | null>(null);

  useEffect(() => {
    if (!open || !unit?.unitId) {
      setDbUnit(null);
      return;
    }
    let active = true;
    void lilyContractClient
      .get<{ data?: Record<string, unknown> }>(`/prty/units/${unit.unitId}`)
      .then((res) => {
        if (!active) return;
        const data = res.data?.data;
        if (data) {
          const ppm = data.pricePerMinute as number | undefined;
          const pph = data.pricePerHour as number | undefined;
          const hourly =
            typeof ppm === "number" && ppm > 0
              ? Math.round(ppm * 60)
              : typeof pph === "number" && pph > 0
                ? pph
                : null;
          setDbUnit({
            availableFromTime: (data.availableFromTime as string) || null,
            availableToTime: (data.availableToTime as string) || null,
            pricePerHour: hourly,
            pricePerDay: (data.pricePerDay as number) || null,
            pricePerMonth: (data.pricePerMonth as number) || null,
            capacity: (data.capacity as number) || null,
            minimumReservationTimeHours: (data.minimumReservationTimeHours as number) || null,
            isDayPass: Boolean(data.isDayPass ?? data.isDaypass),
            rentable: data.rentable != null ? Boolean(data.rentable) : undefined,
            bookable: data.bookable != null ? Boolean(data.bookable) : undefined,
          });
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDbUnit(null);
        const status = (err as { response?: { status?: number } })?.response?.status;
        if (status === 404) {
          showToast.error({
            title: "Unit not found",
            description: `Unit #${unit.unitId} is no longer active in the system.`,
          });
          onOpenChange(false);
        }
      });
    return () => {
      active = false;
    };
  }, [open, unit?.unitId]);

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
    if (!open || !unit) return;
    const next = parseIso(planDate);
    setYear(next.year);
    setMonth(next.month);
    setSelectedDay(next.day);
  }, [open, unit?.key, planDate, unit]);

  const selectedIso = toIsoDate(year, month, selectedDay);

  useEffect(() => {
    if (!open || unit?.unitId == null) {
      setAllBookings([]);
      return;
    }
    let active = true;
    const monthStart = toIsoDate(year, month, 1);
    const lastDay = new Date(year, month + 1, 0).getDate();
    const monthEnd = toIsoDate(year, month, lastDay);

    const params = new URLSearchParams();
    params.set("from", monthStart);
    params.set("to", monthEnd);

    void lilyContractClient
      .get<{ data?: PropertyBookingItem[] }>(`/property-bookings?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setAllBookings(res.data?.data || []);
      })
      .catch(() => {
        if (!active) return;
        setAllBookings([]);
      });
    return () => {
      active = false;
    };
  }, [open, unit?.unitId, year, month, refreshKey]);

  const matchingSlots = useMemo(() => {
    if (!unit?.unitId) return [];
    const slots: Array<{
      id: string;
      booking_reference: string;
      customer_name?: string;
      customer_email?: string;
      total_price?: number;
      status?: string;
      timeSlot?: string;
      isPaymentPending: boolean;
    }> = [];

    for (const b of allBookings) {
      if (b.status === "CANCELLED") continue;
      if (b.bookingType === "BOOKING_CONTRACT" && b.schedules) {
        for (const s of b.schedules) {
          if (
            s.unitId === unit.unitId &&
            s.scheduleDate?.slice(0, 10) === selectedIso &&
            s.status !== "CANCELLED"
          ) {
            const timeSlot =
              s.startTime && s.endTime
                ? `${s.startTime.slice(0, 5)} - ${s.endTime.slice(0, 5)}`
                : s.isFullDay
                  ? "Full Day"
                  : "09:00 - 17:00";

            slots.push({
              id: String(b.bookingContractId || b.id || s.id),
              booking_reference: b.bookingReference || `PB-${b.id}`,
              customer_name: b.customerName,
              customer_email: b.customerEmail,
              total_price: s.priceThb ?? b.grandTotalThb ?? b.totalAmountThb,
              status: b.status || s.status,
              timeSlot,
              isPaymentPending: b.status === "DRAFT",
            });
          }
        }
      }
    }
    return slots;
  }, [allBookings, unit?.unitId, selectedIso]);

  const isOccupied = unit?.status === "OCCUPIED";
  const isMaintenance = unit?.status === "MAINTENANCE";
  const isBookedOnDate = matchingSlots.length > 0;
  const isPaymentPending = matchingSlots.some((b) => b.isPaymentPending);

  const isDayPassUnit = Boolean(
    (dbUnit?.isDayPass ??
      (unit as any)?.isDayPass ??
      (unit as any)?.isDaypass) ||
      unit?.code === "23-000" ||
      unit?.name?.toLowerCase().includes("day pass") ||
      unit?.unitTypeName?.toLowerCase().includes("day pass"),
  );

  const isDisabled = unit?.status === "DISABLED";
  const isRentable = isMaintenance || isOccupied || isDisabled ? false : Boolean(dbUnit?.rentable ?? unit?.rentable);
  const isBookable = isMaintenance || isOccupied || isDisabled ? false : Boolean(dbUnit?.bookable ?? unit?.bookable);

  const rawFromTime = (dbUnit?.availableFromTime || unit?.availableFromTime)?.trim() || null;
  const rawToTime = (dbUnit?.availableToTime || unit?.availableToTime)?.trim() || null;
  const hasTimeSlots = Boolean(rawFromTime && rawToTime) && !isDayPassUnit;
  const fromTimeClean = rawFromTime ? rawFromTime.slice(0, 5) : "";
  const toTimeClean = rawToTime ? rawToTime.slice(0, 5) : "";
  const hourlyRate = dbUnit?.pricePerHour ?? unit?.pricePerHour ?? 500;

  const timelineSlots = useMemo(() => {
    if (!hasTimeSlots || isOccupied || isMaintenance || !unit) return [];
    return computeDailyScheduleTimeline(
      matchingSlots,
      fromTimeClean,
      toTimeClean,
      hourlyRate,
    );
  }, [hasTimeSlots, isOccupied, isMaintenance, unit, matchingSlots, fromTimeClean, toTimeClean, hourlyRate]);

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
            {isOccupied ? (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <Clock className="size-4 text-primary" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Active Tenancy & Occupancy Schedule
                  </h3>
                </div>
                {/* Compact Dedicated Tenancy Row */}
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-700 dark:text-indigo-400">
                        <Building2 className="size-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-sm text-foreground">
                            Active Rental Tenancy
                          </p>
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:text-indigo-300">
                            Active Lease Contract
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Unit: <strong className="text-foreground">{unit.code || unit.name}</strong> · Dedicated 24/7 Access
                        </p>
                      </div>
                    </div>
                    <div className="text-right sm:shrink-0 text-xs">
                      <p className="font-mono font-bold text-sm text-foreground">
                        {unit.pricePerMonth != null ? `${money(unit.pricePerMonth)} / mo` : "Active Contract"}
                      </p>
                      <p className="text-[11px] text-indigo-700 dark:text-indigo-400 font-medium">
                        Rented & Occupied
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : hasTimeSlots ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="size-4 text-primary" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Daily Booking Schedule & Timeline ({fromTimeClean} - {toTimeClean})
                    </h3>
                  </div>
                  {timelineSlots.length > 0 && (
                    <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                      {timelineSlots.filter((s) => s.type === "BOOKED").length} Booked · {timelineSlots.filter((s) => s.type === "FREE").length} Available
                    </span>
                  )}
                </div>

                {timelineSlots.length > 0 ? (
                  /* Compact Structured Booking Roster Table */
                  <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs">
                    <div className="divide-y divide-border/60">
                      {timelineSlots.map((slot, idx) =>
                        slot.type === "BOOKED" ? (
                          <div
                            key={slot.bookingId || slot.timeSlotFormatted || idx}
                            role="button"
                            tabIndex={0}
                            title="Click to view booking contract detail"
                            onClick={() => {
                              if (slot.bookingId) {
                                onOpenChange(false);
                                navigate(`/bookings/customer-bookings/${slot.bookingId}`);
                              }
                            }}
                            className={cn(
                              "p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-all cursor-pointer group rounded-lg",
                              slot.isPaymentPending
                                ? "bg-amber-500/5 hover:bg-amber-500/15 border-l-4 border-amber-500 hover:shadow-xs"
                                : "hover:bg-muted/50 border-l-4 border-primary hover:shadow-xs",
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
                              <p className="text-[11px]">Rate: <strong className="text-foreground">{money(hourlyRate)} / hr</strong></p>
                              <p className="text-[10px] text-emerald-700 dark:text-emerald-400 font-medium">Ready to reserve</p>
                            </div>

                            {/* Action Button */}
                            <div className="md:w-[18%] text-right shrink-0">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 text-xs border-emerald-500/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 shadow-2xs"
                                onClick={() => {
                                  setSelectedBookingSlot({
                                    start: formatMinutesToTime(slot.startMinutes),
                                    end: formatMinutesToTime(slot.endMinutes),
                                  });
                                  setCreateBookingOpen(true);
                                }}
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
                        disabled={!isRentable}
                        onClick={() => setRentNowOpen(true)}
                      >
                        <FileText className="size-3.5 mr-1" />
                        Rent Now
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 text-xs font-semibold px-3 shadow-xs"
                        disabled={!isBookable}
                        onClick={() => {
                          setSelectedBookingSlot({
                            start: fromTimeClean,
                            end: toTimeClean,
                          });
                          setCreateBookingOpen(true);
                        }}
                      >
                        <CalendarCheck className="size-3.5 mr-1" />
                        Book Now
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : matchingSlots.length > 0 ? (
              /* Active Bookings (For units with no hourly slots, e.g. Day Pass / 24-hr) */
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="size-4 text-primary" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Active Reservations & Bookings
                    </h3>
                  </div>
                  <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                    {matchingSlots.length} Booked
                  </span>
                </div>
                <div className="rounded-xl border border-border bg-card overflow-hidden shadow-xs divide-y divide-border/60">
                  {matchingSlots.map((slot, idx) => (
                    <div
                      key={slot.id || idx}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (slot.id) {
                          onOpenChange(false);
                          navigate(`/bookings/customer-bookings/${slot.id}`);
                        }
                      }}
                      className={cn(
                        "p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 transition-all cursor-pointer group rounded-lg",
                        slot.isPaymentPending
                          ? "bg-amber-500/5 hover:bg-amber-500/15 border-l-4 border-amber-500 hover:shadow-xs"
                          : "hover:bg-muted/50 border-l-4 border-primary hover:shadow-xs",
                      )}
                    >
                      <div className="md:w-[26%] shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-block size-2 rounded-full bg-primary" />
                          <p className="font-mono text-xs font-bold text-foreground">
                            {slot.timeSlot || "Full Day"}
                          </p>
                          <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[9px] font-semibold text-primary">
                            Booked
                          </span>
                        </div>
                      </div>
                      <div className="md:w-[32%] min-w-0 flex items-center gap-2.5">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
                          {(slot.customer_name || "CU")
                            .split(" ")
                            .map((p) => p[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-foreground truncate">{slot.customer_name || "Customer"}</p>
                        </div>
                      </div>
                      <div className="md:w-[24%] text-xs text-muted-foreground space-y-0.5">
                        {slot.customer_email && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Mail className="size-3 text-muted-foreground shrink-0" />
                            <span className="truncate text-[11px]">{slot.customer_email}</span>
                          </div>
                        )}
                        <p className="font-mono text-[10px] text-muted-foreground/80">
                          {slot.booking_reference}
                        </p>
                      </div>
                      <div className="md:w-[18%] text-right shrink-0">
                        <p className="font-mono font-bold text-sm text-foreground">
                          {money(slot.total_price)}
                        </p>
                        <div className="mt-0.5">
                          {slot.isPaymentPending ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300">
                              <AlertCircle className="size-3" /> Fee Not Paid
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="size-3" /> Paid
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            {/* 2. SPECIFICATIONS & AMENITIES STRIP */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Specs & Pricing */}
              <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Room Specifications & Rates
                </h3>
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-lg bg-muted/40 p-2">
                    <p className="text-[10px] text-muted-foreground">Capacity</p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {isMaintenance ? "0" : unit.capacity != null ? `${unit.capacity} Persons` : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2">
                    <p className="text-[10px] text-muted-foreground">Area</p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {unit.totalAreaSqm != null ? `${unit.totalAreaSqm} sqm` : "—"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2">
                    <p className="text-[10px] text-muted-foreground">Bookable</p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {isMaintenance ? "No" : unit.bookable ? "Yes" : "No"}
                    </p>
                  </div>
                  <div className="rounded-lg bg-muted/40 p-2">
                    <p className="text-[10px] text-muted-foreground">Rentable</p>
                    <p className="text-xs font-bold text-foreground mt-0.5">
                      {isMaintenance ? "No" : unit.rentable ? "Yes" : "No"}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 border-t border-border/60 text-xs">
                  <div>
                    <span className="text-muted-foreground text-[11px] block">Hourly Rate:</span>
                    <span className="font-bold text-foreground text-xs">
                      {isMaintenance || (dbUnit?.pricePerHour ?? unit.pricePerHour) == null
                        ? "—"
                        : `${money(dbUnit?.pricePerHour ?? unit.pricePerHour)} / hr`}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[11px] block">Daily Rate:</span>
                    <span className="font-bold text-foreground text-xs">
                      {isMaintenance ? "—" : (dbUnit?.pricePerDay ?? unit.pricePerDay) != null ? `${money(dbUnit?.pricePerDay ?? unit.pricePerDay)} / day` : "—"}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground text-[11px] block">Monthly Lease Rate:</span>
                    <span className="font-bold text-foreground text-xs">
                      {isMaintenance ? "—" : (dbUnit?.pricePerMonth ?? unit.pricePerMonth) != null ? `${money(dbUnit?.pricePerMonth ?? unit.pricePerMonth)} / mo` : "—"}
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
                  {(unit.bookable ? [
                    "High-Speed Fiber WiFi (1 Gbps)",
                    "4K UHD Smart Display [75-inch]",
                    "Integrated Video Conferencing",
                    "Magnetic Glass Whiteboard",
                    "Ergonomic Task Chairs",
                    "Complimentary Espresso & Tea"
                  ] : [
                    "Individual Climate Control",
                    "RFID Keycard & Digital Lock",
                    "High-Speed Fiber Internet",
                    "Daily Housekeeping Included"
                  ]).map((item) => (
                    <div key={item} className="flex items-center gap-1.5 text-xs text-foreground/90">
                      <CheckCircle2 className="size-3.5 shrink-0 text-emerald-500" />
                      <span className="truncate">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 3. AGREEMENT TERMS & ATTACHMENTS */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  {isMaintenance ? "Work Order & Safety Protocol" : "Agreement & Tenancy Framework"}
                </h3>
                <span className="font-mono text-xs font-semibold text-foreground">
                  {isOccupied ? "CTR-COMMERCIAL-TENANCY" : "OPEN / AVAILABLE"}
                </span>
              </div>

              {isOccupied ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <p className="text-[10px] text-muted-foreground">Term / Duration</p>
                    <p className="font-semibold text-foreground mt-0.5">12 Months</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Status</p>
                    <p className="font-semibold text-foreground mt-0.5">Active Tenancy</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Deposit Escrow</p>
                    <p className="font-semibold text-foreground mt-0.5">2 Months Security Deposit</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Billing Frequency</p>
                    <p className="font-semibold text-foreground mt-0.5">Monthly in Advance</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No active commercial tenancy lease. This unit is vacant and available for immediate short-term hourly booking or long-term lease contract.
                </p>
              )}
            </div>
          </div>

          {/* Dialog Footer */}
          <DialogFooter className="shrink-0 border-t border-border/70 px-6 py-3.5 bg-muted/20 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              {isMaintenance
                ? "🚫 Unit is under active maintenance. Booking disabled."
                : isOccupied
                  ? "ℹ️ Unit is occupied under long-term commercial tenancy."
                  : isDisabled
                    ? "🚫 Unit is currently disabled."
                    : isBookedOnDate
                      ? `● ${matchingSlots.length} reservation(s) scheduled for this room on ${selectedIso}.`
                      : !isRentable && !isBookable
                        ? "ℹ️ Unit is not configured for direct booking or rental."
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
                disabled={!isRentable}
                onClick={() => setRentNowOpen(true)}
              >
                <FileText className="size-3.5 mr-1.5" />
                Rent Now
              </Button>
              <Button
                variant="default"
                size="sm"
                className="h-9 px-4 text-xs font-semibold"
                disabled={!isBookable}
                onClick={() => {
                  setSelectedBookingSlot(
                    hasTimeSlots
                      ? {
                          start: fromTimeClean,
                          end: toTimeClean,
                        }
                      : null,
                  );
                  setCreateBookingOpen(true);
                }}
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
        onOpenChange={(next) => {
          setCreateBookingOpen(next);
          if (!next) setSelectedBookingSlot(null);
        }}
        initialUnit={
          unit
            ? {
                id: unit.unitId ?? (unit as any).id,
                unitId: unit.unitId ?? (unit as any).id,
                name: unit.name,
                code: unit.code,
                pricePerHour: dbUnit?.pricePerHour ?? unit.pricePerHour ?? null,
                pricePerDay: (dbUnit?.pricePerDay ?? unit.pricePerDay) != null ? (dbUnit?.pricePerDay ?? unit.pricePerDay) : 0,
                pricePerMonth: (dbUnit?.pricePerMonth ?? unit.pricePerMonth) != null ? (dbUnit?.pricePerMonth ?? unit.pricePerMonth) : 0,
                bookable: isBookable,
                rentable: isRentable,
                availableFromTime: rawFromTime || undefined,
                availableToTime: rawToTime || undefined,
                isDayPass: isDayPassUnit,
              }
            : null
        }
        initialDate={planDate}
        initialStartTime={selectedBookingSlot?.start || (rawFromTime ? fromTimeClean : undefined)}
        initialEndTime={selectedBookingSlot?.end || (rawToTime ? toTimeClean : undefined)}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
          onSuccess?.();
        }}
      />

      {/* Embedded Rent Now Modal */}
      <CustomerRentFormDialog
        open={rentNowOpen}
        onOpenChange={setRentNowOpen}
        unit={
          unit
            ? {
                ...unit,
                bookable: isBookable,
                rentable: isRentable,
                pricePerMonth: (dbUnit?.pricePerMonth ?? unit.pricePerMonth) != null ? (dbUnit?.pricePerMonth ?? unit.pricePerMonth) : null,
                pricePerDay: (dbUnit?.pricePerDay ?? unit.pricePerDay) != null ? (dbUnit?.pricePerDay ?? unit.pricePerDay) : null,
              }
            : null
        }
        initialDate={selectedIso}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
          onSuccess?.();
        }}
      />
    </>
  );
}

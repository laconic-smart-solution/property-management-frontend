import type { AvailabilityState } from "@analytics-reporting/shared/types/prty-availability-api.types";
import type { FloorPlanRoom } from "./floor-plan-rooms";

export type RoomDrawerTab = "info" | "bookings" | "contract" | "user" | "maintenance";

export const ROOM_DRAWER_TAB_LABEL: Record<RoomDrawerTab, string> = {
  info: "Info",
  bookings: "Booking",
  contract: "Contract",
  user: "User",
  maintenance: "Maintenance",
};

export function todayIso(): string {
  const d = new Date();
  return toIsoDate(d.getFullYear(), d.getMonth(), d.getDate());
}

export function pad2(value: number) {
  return String(value).padStart(2, "0");
}

export function toIsoDate(year: number, monthIndex: number, day: number) {
  return `${year}-${pad2(monthIndex + 1)}-${pad2(day)}`;
}

export function daysInMonth(year: number, monthIndex: number) {
  return new Date(year, monthIndex + 1, 0).getDate();
}

export function monthGrid(year: number, month: number) {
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

export function unitDisplayName(unit: FloorPlanRoom) {
  return unit.name || unit.code || (unit.unitId != null ? `Unit #${unit.unitId}` : "Room");
}

export function tabsForRoom(unit: FloorPlanRoom): RoomDrawerTab[] {
  const tabs: RoomDrawerTab[] = ["info", "bookings", "contract", "user"];
  if (unit.status === "MAINTENANCE") {
    tabs.push("maintenance");
  }
  return tabs;
}

export const FLOOR_PLAN_STATUS_ORDER: AvailabilityState[] = [
  "AVAILABLE",
  "BOOKED",
  "OCCUPIED",
  "MAINTENANCE",
  "ON_HOLD",
];

export type DailyScheduleSlot =
  | {
      type: "BOOKED";
      startMinutes: number;
      endMinutes: number;
      timeSlotFormatted: string;
      durationLabel: string;
      bookingId?: string;
      bookingRef?: string;
      customerName: string;
      company?: string;
      customerEmail?: string;
      customerPhone?: string;
      totalPrice: number;
      status: string;
      isPaymentPending: boolean;
      qrHoldRemaining?: string;
      note?: string;
    }
  | {
      type: "FREE";
      startMinutes: number;
      endMinutes: number;
      timeSlotFormatted: string;
      durationLabel: string;
      estimatedRate?: number;
    };

export function formatMinutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${pad2(h)}:${pad2(m)}`;
}

function parseTimeToMinutes(t: string | number | undefined, defaultMinutes: number): number {
  if (t == null) return defaultMinutes;
  if (typeof t === "number") {
    return t <= 24 ? t * 60 : t;
  }
  const parts = String(t).trim().split(":");
  const h = parseInt(parts[0] || "0", 10);
  const m = parseInt(parts[1] || "0", 10);
  if (isNaN(h)) return defaultMinutes;
  return h * 60 + (isNaN(m) ? 0 : m);
}

/**
 * Calculates ordered day schedule intervals (interleaving booked and free slots)
 * between opening and closing operating hours for meeting / bookable rooms.
 */
export function computeDailyScheduleTimeline(
  bookings: Array<{
    id?: string;
    booking_reference?: string;
    customer_name?: string;
    customer_email?: string;
    total_price?: number;
    status?: string;
    slots?: string[];
    timeSlot?: string;
    company?: string;
    phone?: string;
    isPaymentPending?: boolean;
    qrHoldRemaining?: string;
  }>,
  openTime: string | number = "08:00",
  closeTime: string | number = "22:00",
  hourlyRate: number = 500,
): DailyScheduleSlot[] {
  const openMin = parseTimeToMinutes(openTime, 8 * 60);
  const closeMin = parseTimeToMinutes(closeTime, 22 * 60);

  if (!bookings || bookings.length === 0) {
    const durHours = (closeMin - openMin) / 60;
    const durLabel = durHours % 1 === 0 ? `${durHours} hrs` : `${durHours.toFixed(1)} hrs`;
    return [
      {
        type: "FREE",
        startMinutes: openMin,
        endMinutes: closeMin,
        timeSlotFormatted: `${formatMinutesToTime(openMin)} - ${formatMinutesToTime(closeMin)}`,
        durationLabel: durLabel,
        estimatedRate: Math.round(durHours * hourlyRate),
      },
    ];
  }

  type ParsedBooking = {
    start: number;
    end: number;
    timeFormatted: string;
    durationLabel: string;
    note?: string;
    raw: (typeof bookings)[0];
  };

  const parsed: ParsedBooking[] = [];

  for (const b of bookings) {
    const rawTime = b.timeSlot || b.slots?.[0] || "";
    let s = openMin;
    let e = closeMin;
    let note: string | undefined = undefined;

    const match = rawTime.match(/(\d{1,2}):(\d{2})\s*[-–—to]+\s*(\d{1,2}):(\d{2})/i);
    if (match) {
      s = Number.parseInt(match[1]!, 10) * 60 + Number.parseInt(match[2]!, 10);
      e = Number.parseInt(match[3]!, 10) * 60 + Number.parseInt(match[4]!, 10);
    }
    const noteMatch = rawTime.match(/\((.*?)\)/);
    if (noteMatch) {
      note = noteMatch[1]!.trim();
    }

    s = Math.max(openMin, Math.min(closeMin, s));
    e = Math.max(s, Math.min(closeMin, e));

    if (e > s) {
      const durHours = (e - s) / 60;
      parsed.push({
        start: s,
        end: e,
        timeFormatted: `${formatMinutesToTime(s)} - ${formatMinutesToTime(e)}`,
        durationLabel: `${durHours % 1 === 0 ? durHours : durHours.toFixed(1)} hrs`,
        note,
        raw: b,
      });
    }
  }

  // Sort bookings chronologically by start time
  parsed.sort((a, b) => a.start - b.start);

  const slots: DailyScheduleSlot[] = [];
  let cur = openMin;

  for (const p of parsed) {
    if (p.start > cur) {
      const dur = (p.start - cur) / 60;
      slots.push({
        type: "FREE",
        startMinutes: cur,
        endMinutes: p.start,
        timeSlotFormatted: `${formatMinutesToTime(cur)} - ${formatMinutesToTime(p.start)}`,
        durationLabel: `${dur % 1 === 0 ? dur : dur.toFixed(1)} hrs`,
        estimatedRate: Math.round(dur * hourlyRate),
      });
    }

    const isPending = p.raw.isPaymentPending ?? p.raw.status === "PENDING_APPROVAL";
    slots.push({
      type: "BOOKED",
      startMinutes: p.start,
      endMinutes: p.end,
      timeSlotFormatted: p.timeFormatted,
      durationLabel: p.durationLabel,
      bookingId: p.raw.id,
      bookingRef: p.raw.booking_reference,
      customerName: p.raw.customer_name || "Guest Booker",
      company: p.raw.company,
      customerEmail: p.raw.customer_email,
      customerPhone: p.raw.phone,
      totalPrice: p.raw.total_price ?? 0,
      status: p.raw.status ?? (isPending ? "PENDING_APPROVAL" : "CONFIRMED"),
      isPaymentPending: isPending,
      qrHoldRemaining: p.raw.qrHoldRemaining,
      note: p.note,
    });

    cur = Math.max(cur, p.end);
  }

  if (cur < closeMin) {
    const dur = (closeMin - cur) / 60;
    slots.push({
      type: "FREE",
      startMinutes: cur,
      endMinutes: closeMin,
      timeSlotFormatted: `${formatMinutesToTime(cur)} - ${formatMinutesToTime(closeMin)}`,
      durationLabel: `${dur % 1 === 0 ? dur : dur.toFixed(1)} hrs`,
      estimatedRate: Math.round(dur * hourlyRate),
    });
  }

  return slots;
}


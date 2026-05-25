import type { PrtyUnitDto } from "@repo/property-management/src/shared/types/prty-api.types";
import type { CustomerBooking, CustomerBookingStatus } from "../types/booking.types";

/** Bookings that block the same slot keys as the customer flow. */
const BLOCKING_STATUSES: CustomerBookingStatus[] = [
  "PENDING_APPROVAL",
  "APPROVED",
  "CONFIRMED",
];

/** Merge lily customer bookings for a day → prty unit id → booked slot keys (HH:mm). */
export function buildBookedSlotsByPrtyUnitId(rows: CustomerBooking[]): Map<number, Set<string>> {
  const map = new Map<number, Set<string>>();
  for (const r of rows) {
    if (!BLOCKING_STATUSES.includes(r.status)) continue;
    const pid = r.prty_unit_id;
    if (pid == null || !Number.isFinite(pid)) continue;
    let set = map.get(pid);
    if (!set) {
      set = new Set();
      map.set(pid, set);
    }
    for (const s of r.slots ?? []) {
      const t = s.trim();
      if (t) set.add(t);
    }
  }
  return map;
}

/** Parse "HH:mm" or "HH:mm:ss" or similar → minutes from midnight. */
export function parseTimeFieldToMinutes(value: string | undefined, fallbackMinutes: number): number {
  if (!value?.trim()) return fallbackMinutes;
  const parts = value.trim().split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1] ?? 0);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallbackMinutes;
  return h * 60 + m;
}

function slotTokenToMinutes(token: string): number | null {
  const m = token.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (!Number.isFinite(h) || !Number.isFinite(min)) return null;
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

/**
 * Same intent as customer explore hourly booking: AVAILABLE bookable unit, within daily window,
 * minimum duration, evenly spaced slots, and no overlapping booked slot keys for that day.
 */
export function isPrtyUnitFreeForAdminSlotSelection(
  u: PrtyUnitDto,
  requestedSlots: string[],
  stepMinutes: number,
  bookedSlotsByUnitId: Map<number, Set<string>> | null,
): boolean {
  if (u.id == null || !Number.isFinite(u.id)) return false;
  if (u.status != null && u.status !== "AVAILABLE") return false;
  if (u.bookable === false) return false;
  if (u.reservable === false) return false;
  if (u.facility === true) return false;

  const fromM = parseTimeFieldToMinutes(u.availableFromTime, 9 * 60);
  const toM = parseTimeFieldToMinutes(u.availableToTime, 18 * 60);
  const minHours = u.minimumReservationTimeHours ?? 1;
  const minDur = Math.max(1, Math.round(Number(minHours) * 60));
  if (requestedSlots.length === 0 || stepMinutes <= 0) return false;

  const slotMins: number[] = [];
  for (const s of requestedSlots) {
    const mm = slotTokenToMinutes(s);
    if (mm == null) return false;
    slotMins.push(mm);
  }
  slotMins.sort((a, b) => a - b);
  if (slotMins.length !== requestedSlots.length) return false;

  for (let i = 1; i < slotMins.length; i++) {
    if (slotMins[i]! - slotMins[i - 1]! !== stepMinutes) return false;
  }

  const durationMinutes = requestedSlots.length * stepMinutes;
  if (durationMinutes < minDur) return false;

  for (const m of slotMins) {
    if (m < fromM || m >= toM) return false;
  }

  const pid = Math.trunc(Number(u.id));
  if (bookedSlotsByUnitId != null) {
    const booked = bookedSlotsByUnitId.get(pid);
    if (booked != null) {
      for (const s of requestedSlots) {
        if (booked.has(s.trim())) return false;
      }
    }
  }
  return true;
}

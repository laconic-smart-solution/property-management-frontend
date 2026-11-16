import type { DayScheduleItem } from "../components/DayScheduleCard";

export interface ExistingBookingSlot {
  id?: number | string;
  unitId: number;
  unitName?: string;
  unitCode?: string;
  date: string; // "YYYY-MM-DD"
  startTime: string; // "HH:mm" (e.g. "09:00")
  endTime: string; // "HH:mm" (e.g. "17:00")
  bookingRef?: string;
  customerName?: string;
  status?: string;
}

export interface ScheduleConflict {
  date: string;
  unitId: number;
  unitName: string;
  requestedStart: string;
  requestedEnd: string;
  conflictingSlot: ExistingBookingSlot;
}

/**
 * Converts "HH:mm" string to minutes from midnight (0 to 1439).
 */
export function timeToMinutes(timeStr: string | null | undefined): number {
  if (!timeStr) return 0;
  const parts = timeStr.trim().split(":");
  const hours = parseInt(parts[0] || "0", 10);
  const minutes = parseInt(parts[1] || "0", 10);
  if (isNaN(hours) || isNaN(minutes)) return 0;
  return hours * 60 + minutes;
}

/**
 * Formats minutes from midnight back to "HH:mm".
 */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(Math.max(0, minutes) / 60);
  const m = Math.max(0, minutes) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * Checks whether two time intervals overlap on the same date.
 * Range [startA, endA) overlaps with [startB, endB) if startA < endB and endA > startB.
 */
export function doTimeIntervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const minAStart = timeToMinutes(startA);
  const minAEnd = timeToMinutes(endA);
  const minBStart = timeToMinutes(startB);
  const minBEnd = timeToMinutes(endB);

  // If start is after end (e.g. invalid input), handle gracefully
  if (minAEnd <= minAStart || minBEnd <= minBStart) {
    return false;
  }

  return minAStart < minBEnd && minAEnd > minBStart;
}

/**
 * Extracts normalized `ExistingBookingSlot` records from backend `PropertyBooking` items or mock data.
 */
export function extractExistingBookingSlots(
  rawBookings: unknown[] | null | undefined
): ExistingBookingSlot[] {
  if (!rawBookings || !Array.isArray(rawBookings)) return [];

  const slots: ExistingBookingSlot[] = [];

  for (const b of rawBookings) {
    if (!b || typeof b !== "object") continue;
    const booking = b as Record<string, unknown>;

    // Skip cancelled bookings
    const status = String(booking.status || "").toUpperCase();
    if (status === "CANCELLED" || status === "REJECTED") continue;

    const bookingRef = String(booking.bookingReference || booking.booking_reference || booking.code || "");
    const customerUser = booking.customerUser as Record<string, unknown> | undefined;
    const customerName =
      String(
        customerUser?.name ||
          customerUser?.firstName ||
          booking.customerName ||
          booking.customer_name ||
          booking.guestName ||
          "Customer"
      );

    // 1. Check nested `schedules` array (from PropertyBooking / BookingContract)
    const schedules = booking.schedules as Array<Record<string, unknown>> | undefined;
    if (Array.isArray(schedules) && schedules.length > 0) {
      for (const s of schedules) {
        if (s.status === "CANCELLED") continue;
        const unitId = Number(s.unitId || s.unit_id || (s.unit as Record<string, unknown>)?.id);
        const scheduleDate = String(s.scheduleDate || s.schedule_date || s.date || "").slice(0, 10);
        const startTime = String(s.startTime || s.start_time || "").slice(0, 5);
        const endTime = String(s.endTime || s.end_time || "").slice(0, 5);

        if (unitId && scheduleDate && startTime && endTime) {
          slots.push({
            id: s.id != null ? String(s.id) : undefined,
            unitId,
            unitName: String((s.unit as Record<string, unknown>)?.name || ""),
            unitCode: String((s.unit as Record<string, unknown>)?.code || ""),
            date: scheduleDate,
            startTime,
            endTime,
            bookingRef,
            customerName,
            status,
          });
        }
      }
      continue;
    }

    // 2. Check top-level booking contract / rental contract slots
    const unitId = Number(
      booking.unitId ||
        booking.unit_id ||
        (booking.unit as Record<string, unknown>)?.id ||
        (booking.propertyUnit as Record<string, unknown>)?.id
    );

    const startDate = String(booking.startDate || booking.start_date || "").slice(0, 10);
    const endDate = String(booking.endDate || booking.end_date || startDate).slice(0, 10);
    const startTime = String(booking.startTime || booking.start_time || "08:00").slice(0, 5);
    const endTime = String(booking.endTime || booking.end_time || "22:00").slice(0, 5);

    if (unitId && startDate) {
      // If multi-day rental or holding deposit
      slots.push({
        id: booking.id != null ? String(booking.id) : undefined,
        unitId,
        unitName: String((booking.unit as Record<string, unknown>)?.name || ""),
        unitCode: String((booking.unit as Record<string, unknown>)?.code || ""),
        date: startDate,
        startTime,
        endTime,
        bookingRef,
        customerName,
        status,
      });

      if (endDate && endDate !== startDate) {
        // Also register slot on end date if distinct
        slots.push({
          id: booking.id != null ? String(booking.id) : undefined,
          unitId,
          unitName: String((booking.unit as Record<string, unknown>)?.name || ""),
          unitCode: String((booking.unit as Record<string, unknown>)?.code || ""),
          date: endDate,
          startTime,
          endTime,
          bookingRef,
          customerName,
          status,
        });
      }
    }
  }

  return slots;
}

/**
 * Finds if there is an existing booking conflict for a given unit, date, and time slot.
 */
export function findSlotConflict(
  unitId: number,
  date: string,
  startTime: string,
  endTime: string,
  existingSlots: ExistingBookingSlot[],
  excludeBookingId?: string | number
): ExistingBookingSlot | null {
  if (!unitId || !date || !startTime || !endTime) return null;

  for (const slot of existingSlots) {
    if (excludeBookingId && String(slot.id) === String(excludeBookingId)) {
      continue;
    }
    if (slot.unitId !== unitId) continue;
    if (slot.date !== date) continue;

    if (doTimeIntervalsOverlap(startTime, endTime, slot.startTime, slot.endTime)) {
      return slot;
    }
  }

  return null;
}

/**
 * Returns all existing booked slots for a specific unit and date.
 */
export function getUnitBookedSlotsForDate(
  unitId: number,
  date: string,
  existingSlots: ExistingBookingSlot[],
  excludeBookingId?: string | number
): ExistingBookingSlot[] {
  if (!unitId || !date) return [];

  return existingSlots.filter((slot) => {
    if (excludeBookingId && String(slot.id) === String(excludeBookingId)) {
      return false;
    }
    return slot.unitId === unitId && slot.date === date;
  });
}

/**
 * Returns unit availability summary for a given day (e.g. for unit picker pills/badges).
 */
export function getUnitAvailabilitySummary(
  unitId: number,
  date: string,
  existingSlots: ExistingBookingSlot[]
): {
  status: "AVAILABLE" | "PARTIALLY_BOOKED" | "FULLY_BOOKED";
  bookedSlots: ExistingBookingSlot[];
  summaryLabel: string;
} {
  const bookedSlots = getUnitBookedSlotsForDate(unitId, date, existingSlots);
  if (bookedSlots.length === 0) {
    return {
      status: "AVAILABLE",
      bookedSlots: [],
      summaryLabel: "Available all day",
    };
  }

  const slotLabels = bookedSlots.map((s) => `${s.startTime}–${s.endTime}`).join(", ");
  return {
    status: bookedSlots.length >= 3 ? "FULLY_BOOKED" : "PARTIALLY_BOOKED",
    bookedSlots,
    summaryLabel: `Booked: ${slotLabels}`,
  };
}

/**
 * Validates all day schedules and unit slots against existing bookings.
 */
export function validateScheduleSlotsAvailability(
  daySchedules: DayScheduleItem[],
  existingSlots: ExistingBookingSlot[],
  excludeBookingId?: string | number
): {
  hasConflict: boolean;
  conflicts: ScheduleConflict[];
} {
  const conflicts: ScheduleConflict[] = [];

  for (const day of daySchedules) {
    const date = day.date;
    for (const unit of day.selectedUnits) {
      if (unit.isDayPass || unit.code === "23-000") {
        continue; // Day pass units allow multi-occupancy; bypass exclusive slot collision check
      }
      const startTime = unit.startTime || day.startTime || "08:00";
      const endTime = unit.endTime || day.endTime || "22:00";

      const conflict = findSlotConflict(
        unit.id,
        date,
        startTime,
        endTime,
        existingSlots,
        excludeBookingId
      );

      if (conflict) {
        conflicts.push({
          date,
          unitId: unit.id,
          unitName: unit.name || unit.code || `Unit #${unit.id}`,
          requestedStart: startTime,
          requestedEnd: endTime,
          conflictingSlot: conflict,
        });
      }
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
  };
}

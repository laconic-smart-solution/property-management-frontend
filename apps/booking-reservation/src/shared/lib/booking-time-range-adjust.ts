import type { PrtyUnitDto } from "@repo/property-management/src/shared/types/prty-api.types";
import { parseTimeFieldToMinutes } from "./admin-booking-unit-availability";
import { minutesToSlot, slotToMinutes } from "./customer-booking-slot-range";

/** Daily operating window for time snapping (end minute is inclusive for picker max, same as customer explore). */
export function adminOperatingWindowMinutes(unit: PrtyUnitDto | null): { fromM: number; toM: number } {
  if (!unit) {
    return { fromM: 0, toM: 24 * 60 };
  }
  return {
    fromM: parseTimeFieldToMinutes(unit.availableFromTime, 8 * 60),
    toM: parseTimeFieldToMinutes(unit.availableToTime, 22 * 60),
  };
}

/** Minimum booking length from catalog, or fallback when unit is unknown (see options). */
export function adminMinBookingDurationMinutes(
  unit: PrtyUnitDto | null,
  stepMinutes: number,
  opts?: { whenNoUnitUseHourDefault?: boolean },
): number {
  const step = Math.max(1, Math.round(stepMinutes));
  if (
    unit != null &&
    unit.minimumReservationTimeHours != null &&
    Number.isFinite(Number(unit.minimumReservationTimeHours))
  ) {
    return Math.max(1, Math.round(Number(unit.minimumReservationTimeHours) * 60));
  }
  if (opts?.whenNoUnitUseHourDefault === false) {
    return step;
  }
  return Math.max(step, 60);
}

export function formatAdminMinBookingLabel(hours: number | undefined | null): string {
  const normalized = hours != null && Number.isFinite(Number(hours)) && Number(hours) > 0 ? Number(hours) : 1;
  if (normalized < 1) {
    return `${Math.round(normalized * 60)} min`;
  }
  if (Number.isInteger(normalized)) {
    return `${normalized}h`;
  }
  return `${normalized.toFixed(2).replace(/\.?0+$/, "")}h`;
}

function snapStartToGrid(minutes: number, windowStart: number, windowEnd: number, step: number): number {
  const hi = Math.max(windowStart, windowEnd - step);
  const clamped = Math.max(windowStart, Math.min(minutes, hi));
  const steps = Math.round((clamped - windowStart) / step);
  return Math.max(windowStart, Math.min(windowStart + steps * step, hi));
}

function snapEndToGrid(minutes: number, start: number, windowEnd: number, step: number): number {
  const lo = start + step;
  const clamped = Math.max(lo, Math.min(minutes, windowEnd));
  const steps = Math.round((clamped - start) / step);
  return Math.max(lo, Math.min(start + steps * step, windowEnd));
}

/** Smallest end > start on the slot grid with duration at least `minDur` minutes. */
function alignEndToMinDurationAndStep(
  start: number,
  minDur: number,
  step: number,
  windowEnd: number,
): number {
  const delta = Math.max(minDur, step);
  const stepsUp = Math.max(1, Math.ceil(delta / step));
  return Math.min(start + stepsUp * step, windowEnd);
}

/** `<input type="time">` cannot represent 24:00; cap for display while keeping slot math elsewhere. */
export function minutesToTimeInputValue(totalMinutes: number): string {
  const capped = Math.max(0, Math.min(totalMinutes, 23 * 60 + 59));
  return minutesToSlot(capped);
}

/**
 * When start changes: snap to grid, then ensure end is at least min duration after start (customer SpaceDetailPage).
 */
export function computeTimesAfterStartChange(input: {
  newStartHm: string;
  prevEndHm: string;
  stepMinutes: number;
  unit: PrtyUnitDto | null;
  whenNoUnitMinFallback?: { useHourDefault: boolean };
}): { start: string; end: string } | null {
  const startRaw = slotToMinutes(input.newStartHm.trim());
  if (startRaw == null) return null;
  const { fromM, toM } = adminOperatingWindowMinutes(input.unit);
  const step = Math.max(1, Math.round(input.stepMinutes));
  const minDur = adminMinBookingDurationMinutes(input.unit, step, {
    whenNoUnitUseHourDefault: input.whenNoUnitMinFallback?.useHourDefault !== false,
  });

  if (toM - fromM < minDur) {
    return {
      start: minutesToTimeInputValue(fromM),
      end: minutesToTimeInputValue(toM),
    };
  }

  const snappedStart = snapStartToGrid(startRaw, fromM, toM, step);
  const prevEnd = slotToMinutes(input.prevEndHm.trim()) ?? snappedStart + minDur;

  let nextEnd: number;
  if (prevEnd < snappedStart + minDur) {
    nextEnd = alignEndToMinDurationAndStep(snappedStart, minDur, step, toM);
  } else {
    nextEnd = snapEndToGrid(prevEnd, snappedStart, toM, step);
  }

  return {
    start: minutesToTimeInputValue(snappedStart),
    end: minutesToTimeInputValue(Math.min(nextEnd, toM)),
  };
}

/** When only end changes: snap to grid against current start (customer SpaceDetailPage). */
export function computeTimesAfterEndChange(input: {
  prevStartHm: string;
  newEndHm: string;
  stepMinutes: number;
  unit: PrtyUnitDto | null;
}): { end: string } | null {
  const startM = slotToMinutes(input.prevStartHm.trim());
  const endRaw = slotToMinutes(input.newEndHm.trim());
  if (startM == null || endRaw == null) return null;
  const { toM } = adminOperatingWindowMinutes(input.unit);
  const step = Math.max(1, Math.round(input.stepMinutes));
  const nextEnd = snapEndToGrid(endRaw, startM, toM, step);
  return { end: minutesToTimeInputValue(Math.min(nextEnd, toM)) };
}

/**
 * If current range is shorter than the unit minimum (e.g. user just selected a unit), extend end.
 */
export function ensureMinDurationEnd(input: {
  startHm: string;
  endHm: string;
  stepMinutes: number;
  unit: PrtyUnitDto | null;
  whenNoUnitMinFallback?: { useHourDefault: boolean };
}): string | null {
  const startM = slotToMinutes(input.startHm.trim());
  const endM = slotToMinutes(input.endHm.trim());
  if (startM == null || endM == null) return null;
  const step = Math.max(1, Math.round(input.stepMinutes));
  const minDur = adminMinBookingDurationMinutes(input.unit, step, {
    whenNoUnitUseHourDefault: input.whenNoUnitMinFallback?.useHourDefault !== false,
  });
  const { toM } = adminOperatingWindowMinutes(input.unit);
  if (endM >= startM + minDur) return null;
  const aligned = alignEndToMinDurationAndStep(startM, minDur, step, toM);
  return minutesToTimeInputValue(aligned);
}

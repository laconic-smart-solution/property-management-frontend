import {
  exploreBookingTaxableAmountBeforeVatThb,
  exploreBookingTotalThb,
  exploreBookingVatFromInclusiveThb,
} from "@customer-app/features/explore/lib/explore-price-rounding";
import {
  toAmPm,
  toHm,
  toMinutes,
} from "@customer-app/features/explore/lib/space-booking-time";
import { unitMinimumReservationMinutes } from "@customer-app/features/booking/lib/customer-booking-display";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";

export type MultiBookingUnit = {
  id: number;
  bookingUnitId: string;
  name: string;
  code?: string;
  floorLabel?: string;
  pricePerMinute: number;
  pricePerDay?: number;
  minimumReservationTimeHours: number;
  availableFromTime: string;
  availableToTime: string;
  needApproval: boolean;
};

export type MultiBookingDaySchedule = {
  date: string;
  startTime: string;
  endTime: string;
  selectedUnits: MultiBookingUnit[];
};

export type MultiBookingTicketItem = {
  key: string;
  date: string;
  unit: MultiBookingUnit;
  startTime: string;
  endTime: string;
};

export function ticketItemKey(date: string, unitId: number): string {
  return `${date}-${unitId}`;
}

export type MultiBookingLine = {
  key: string;
  date: string;
  unit: MultiBookingUnit;
  startTime: string;
  endTime: string;
  startMinutes: number;
  endMinutes: number;
  durationMinutes: number;
  slots: string[];
  totalPrice: number;
  amountBeforeVat: number;
  vatAmount: number;
  error: string | null;
};

export const MULTI_BOOKING_MAX_DAYS = 14;

export function getDatesInRange(startIso: string, endIso: string): string[] {
  if (!startIso) return [];
  if (!endIso || endIso < startIso) return [startIso];
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${endIso}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) {
    return [startIso];
  }
  const dates: string[] = [];
  const cur = new Date(start);
  let guard = 0;
  while (cur <= end && guard < MULTI_BOOKING_MAX_DAYS) {
    dates.push(
      `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`,
    );
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return dates;
}

export function unitDisplayLabel(unit: {
  name?: string;
  code?: string;
  id?: number;
}): string {
  const name = unit.name?.trim();
  const code = unit.code?.trim();
  if (name && code && name !== code) return `${name} (${code})`;
  return name || code || `Unit #${unit.id ?? ""}`;
}

function hourlyFallback(unit: Pick<PrtyUnitDto, "pricePerMinute">): number {
  if (unit.pricePerMinute != null && unit.pricePerMinute > 0) {
    return Math.max(80, Math.round(unit.pricePerMinute * 60));
  }
  return 200;
}

export function prtyUnitToMultiBookingUnit(
  unit: PrtyUnitDto,
): MultiBookingUnit | null {
  if (unit.id == null) return null;
  const hourly = hourlyFallback(unit);
  const pricePerMinute =
    unit.pricePerMinute != null &&
    Number.isFinite(unit.pricePerMinute) &&
    unit.pricePerMinute > 0
      ? unit.pricePerMinute
      : hourly / 60;
  const minHoursRaw = unit.minimumReservationTimeHours ?? 1;
  const minHours =
    Number.isFinite(minHoursRaw) && minHoursRaw > 0 ? minHoursRaw : 1;
  return {
    id: unit.id,
    bookingUnitId: unit.code?.trim() || String(unit.id),
    name: unit.name?.trim() || unit.code?.trim() || `Unit ${unit.id}`,
    code: unit.code?.trim() || undefined,
    floorLabel: unit.floorDisplayName?.trim() || undefined,
    pricePerMinute,
    pricePerDay:
      unit.pricePerDay != null && unit.pricePerDay > 0
        ? unit.pricePerDay
        : undefined,
    minimumReservationTimeHours: minHours,
    availableFromTime: unit.availableFromTime?.trim() || "09:00",
    availableToTime: unit.availableToTime?.trim() || "18:00",
    needApproval: unit.needApproval === true,
  };
}

export function exploreSpaceToMultiBookingUnit(
  space: ExploreSpace,
): MultiBookingUnit | null {
  const id = Number(space.id);
  if (!Number.isFinite(id)) return null;
  return {
    id,
    bookingUnitId: space.bookingUnitId || space.id,
    name: space.name,
    code: space.bookingUnitId !== space.id ? space.bookingUnitId : undefined,
    floorLabel: space.floorLabel,
    pricePerMinute: space.pricePerMinute,
    pricePerDay: space.pricePerDay,
    minimumReservationTimeHours: space.minimumReservationTimeHours,
    availableFromTime: space.availableFromTime || "09:00",
    availableToTime: space.availableToTime || "18:00",
    needApproval: space.needApproval,
  };
}

export function buildSlotsForRange(
  startMinutes: number,
  endMinutes: number,
  stepMinutes: number,
): string[] {
  if (endMinutes <= startMinutes || stepMinutes <= 0) return [];
  const slots: string[] = [];
  for (let cursor = startMinutes; cursor < endMinutes; cursor += stepMinutes) {
    slots.push(toHm(cursor));
  }
  return slots;
}

export function buildMultiBookingLine(input: {
  date: string;
  unit: MultiBookingUnit;
  startTime: string;
  endTime: string;
}): MultiBookingLine {
  const { date, unit, startTime, endTime } = input;
  const startMinutes = toMinutes(startTime) ?? 0;
  const endMinutes = toMinutes(endTime) ?? 0;
  const windowStart = toMinutes(unit.availableFromTime) ?? 9 * 60;
  const windowEnd = toMinutes(unit.availableToTime) ?? 18 * 60;
  const step = unitMinimumReservationMinutes(unit.minimumReservationTimeHours);
  const durationMinutes = endMinutes > startMinutes ? endMinutes - startMinutes : 0;
  const isFullDay =
    durationMinutes > 0 &&
    startMinutes === windowStart &&
    endMinutes === windowEnd;
  const listedDaily =
    isFullDay && unit.pricePerDay != null && unit.pricePerDay > 0
      ? unit.pricePerDay
      : 0;
  const totalPrice =
    listedDaily > 0
      ? listedDaily
      : exploreBookingTotalThb(unit.pricePerMinute, durationMinutes);
  const slots = buildSlotsForRange(startMinutes, endMinutes, step);

  let error: string | null = null;
  if (durationMinutes <= 0) {
    error = "End time must be after start time.";
  } else if (startMinutes < windowStart || endMinutes > windowEnd) {
    error = `${unitDisplayLabel(unit)} is open ${toAmPm(windowStart)} – ${toAmPm(windowEnd)}.`;
  } else if (durationMinutes < step) {
    error = `Minimum ${Math.round(step / 60) === step / 60 && step >= 60 ? `${step / 60}h` : `${step} min`} for ${unitDisplayLabel(unit)}.`;
  } else if (durationMinutes % step !== 0) {
    error = `Time must be in ${step}-minute steps for ${unitDisplayLabel(unit)}.`;
  } else if (slots.length === 0) {
    error = "No bookable slots in this range.";
  }

  return {
    key: ticketItemKey(date, unit.id),
    date,
    unit,
    startTime,
    endTime,
    startMinutes,
    endMinutes,
    durationMinutes,
    slots,
    totalPrice: error ? 0 : totalPrice,
    amountBeforeVat: error
      ? 0
      : exploreBookingTaxableAmountBeforeVatThb(totalPrice),
    vatAmount: error ? 0 : exploreBookingVatFromInclusiveThb(totalPrice),
    error,
  };
}

export function expandScheduleToLines(input: {
  isCustomSchedule: boolean;
  dateList: string[];
  defaultUnits: MultiBookingUnit[];
  defaultStartTime: string;
  defaultEndTime: string;
  daySchedules: MultiBookingDaySchedule[];
}): MultiBookingLine[] {
  const {
    isCustomSchedule,
    dateList,
    defaultUnits,
    defaultStartTime,
    defaultEndTime,
    daySchedules,
  } = input;
  const lines: MultiBookingLine[] = [];
  if (!isCustomSchedule) {
    for (const date of dateList) {
      for (const unit of defaultUnits) {
        lines.push(
          buildMultiBookingLine({
            date,
            unit,
            startTime: defaultStartTime,
            endTime: defaultEndTime,
          }),
        );
      }
    }
    return lines;
  }
  for (const day of daySchedules) {
    for (const unit of day.selectedUnits) {
      lines.push(
        buildMultiBookingLine({
          date: day.date,
          unit,
          startTime: day.startTime,
          endTime: day.endTime,
        }),
      );
    }
  }
  return lines;
}

export function formatLongDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

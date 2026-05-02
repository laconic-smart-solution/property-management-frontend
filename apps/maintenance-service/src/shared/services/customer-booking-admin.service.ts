import { maintenanceClient } from "../api/maintenance-client";

/** Match Lily `BookCustomerBookingStatus` — bookings that should prompt before maintenance on a unit. */
const ACTIVE_STATUSES = new Set<string>([
  "PENDING_APPROVAL",
  "APPROVED",
  "CONFIRMED",
]);

type ApiEnvelope<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: unknown;
};

export type CustomerBookingForUnitRow = {
  id?: number;
  customerName?: string | null;
  customerEmail?: string | null;
  bookingReference?: string | null;
  status?: string | null;
  bookingDate?: string | null;
};

/**
 * Admin list for the current org (`X-Organization-Id`). Uses `prtyUnitId` → Lily `unit.id`.
 */
/** Local calendar date `YYYY-MM-DD` (browser timezone). */
export function localCalendarDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * True when the booking's calendar date is today or later. Missing date is treated as
 * "unknown" and kept visible so we do not skip the warning incorrectly.
 */
export function isBookingDateTodayOrFuture(
  bookingDate: string | null | undefined,
  today: string = localCalendarDateString(new Date()),
): boolean {
  if (bookingDate == null || String(bookingDate).trim() === "") {
    return true;
  }
  const day = String(bookingDate).slice(0, 10);
  return day >= today;
}

export async function fetchBookingsForUnit(
  unitId: number,
): Promise<CustomerBookingForUnitRow[]> {
  const res = await maintenanceClient.post<ApiEnvelope<CustomerBookingForUnitRow[]>>(
    "/bookings/customer-bookings/pageable",
    {
      pageNumber: 1,
      pageSize: 200,
      sortBy: "updatedAt",
      sortOrder: "DESC",
      filter: { prtyUnitId: unitId },
    },
  );
  if (!res.data.success || res.data.data == null) {
    throw new Error(res.data.message || "Failed to load customer bookings");
  }
  return res.data.data;
}

/**
 * Active-status bookings that matter for maintenance overlap: `bookingDate` is today or later
 * in the browser's local calendar (excludes past dates).
 */
export function filterActiveCustomerBookings(
  rows: CustomerBookingForUnitRow[],
): CustomerBookingForUnitRow[] {
  const today = localCalendarDateString(new Date());
  return rows.filter(
    (r) =>
      r.status != null &&
      ACTIVE_STATUSES.has(String(r.status)) &&
      isBookingDateTodayOrFuture(r.bookingDate, today),
  );
}

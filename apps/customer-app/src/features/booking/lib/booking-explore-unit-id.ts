import type { CustomerBooking } from "@repo/booking-reservation";

/** Property unit id for explore / image APIs: prefer `prty_unit_id`, else numeric `unit_id`. */
export function exploreUnitRouteId(booking: CustomerBooking | null): {
  key: string;
  enabled: boolean;
} {
  if (!booking) return { key: "", enabled: false };
  if (booking.prty_unit_id != null) {
    return { key: String(booking.prty_unit_id), enabled: true };
  }
  const u = booking.unit_id?.trim() ?? "";
  if (!u) return { key: "", enabled: false };
  const numericUnitOnly = /^\d+$/.test(u);
  return { key: u, enabled: numericUnitOnly };
}

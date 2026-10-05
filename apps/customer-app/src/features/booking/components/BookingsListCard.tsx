import { Link } from "react-router-dom";
import type { CustomerBooking } from "@repo/booking-reservation";
import { Button, cn } from "@repo/ui";
import { exploreUnitRouteId } from "@customer-app/features/booking/lib/booking-explore-unit-id";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatCustomerBookingDurationLabel,
  formatSlotsRangeAmPm,
  resolveCustomerBookingTimeWindow,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";

function customerStatusBadgeClass(status: CustomerBooking["status"]): string {
  switch (status) {
    case "APPROVED":
      return "bg-amber-50 text-amber-900 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:ring-amber-800";
    case "CONFIRMED":
      return "bg-teal-50 text-[#115E59] ring-1 ring-teal-200 dark:bg-teal-950/50 dark:text-teal-200 dark:ring-teal-800";
    case "PENDING_APPROVAL":
      return "bg-orange-50 text-[#9A3412] ring-1 ring-orange-200 dark:bg-orange-950/50 dark:text-orange-200 dark:ring-orange-800";
    case "CANCELLED":
    case "REJECTED":
      return "bg-red-50 text-[#991B1B] ring-1 ring-red-200 dark:bg-red-950/50 dark:text-red-200 dark:ring-red-800";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function bookingUnitTitle(booking: CustomerBooking): string {
  const name = booking.unit_name?.trim();
  if (name) return name;
  return booking.unit_id ? `Unit ${booking.unit_id}` : "Unit";
}

function formatPrice(booking: CustomerBooking): string {
  const amount = booking.total_price.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const code = booking.currency_code?.trim();
  return code ? `฿${amount} ${code}` : `฿${amount}`;
}

type BookingsListCardProps = {
  booking: CustomerBooking;
  storedKey?: string;
  bookingHref: string;
};

export function BookingsListCard({
  booking,
  storedKey,
  bookingHref,
}: BookingsListCardProps) {
  const title = bookingUnitTitle(booking);
  const explore = exploreUnitRouteId(booking);
  const timeLabel =
    booking.slots && booking.slots.length > 0
      ? formatSlotsRangeAmPm(booking.slots)
      : "";
  const window = resolveCustomerBookingTimeWindow(booking.slots, null);
  const durationLabel = window
    ? formatCustomerBookingDurationLabel(window.durationMinutes)
    : "";
  const ref = booking.booking_reference || booking.id;
  const cancelled =
    booking.status === "CANCELLED" || booking.status === "REJECTED";

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-primary/25">
      <Link
        to={bookingHref}
        className="flex flex-col gap-4 p-3 sm:flex-row sm:items-stretch sm:p-4"
      >
        <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-muted/80 sm:h-auto sm:w-38 lg:w-44">
          {storedKey ? (
            <ExploreUnitImageFromStoredKey
              storedKey={storedKey}
              alt={title}
              className="block size-full min-h-0"
              imgClassName="size-full object-cover"
            />
          ) : (
            <SpacePhotoPlaceholder
              className="size-full rounded-none"
              title={title}
            />
          )}
          {cancelled ? (
            <span className="absolute left-2 top-2 rounded-md bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-destructive shadow-sm ring-1 ring-border">
              {customerStatusLabel(booking.status)}
            </span>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="min-w-0 text-base font-semibold tracking-tight text-foreground">
                {title}
              </h3>
              <p className="shrink-0 text-base font-semibold tabular-nums text-foreground">
                {formatPrice(booking)}
              </p>
            </div>
            {!cancelled ? (
              <span
                className={cn(
                  "mt-2 inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-medium",
                  customerStatusBadgeClass(booking.status),
                )}
              >
                {customerStatusLabel(booking.status)}
              </span>
            ) : null}
            <p className="mt-2 text-sm text-muted-foreground">
              {formatBookingDateLabel(booking.booking_date)}
              {timeLabel ? ` · ${timeLabel}` : ""}
              {durationLabel ? ` · ${durationLabel}` : ""}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Booking reference {ref}
              {explore.enabled && booking.unit_id
                ? ` · ${booking.unit_id}`
                : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="outline" className="text-xs">
              <span>View details</span>
            </Button>
          </div>
        </div>
      </Link>
    </article>
  );
}

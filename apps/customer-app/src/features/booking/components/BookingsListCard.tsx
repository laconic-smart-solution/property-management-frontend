import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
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
      return "bg-brass-soft text-brass-ink ring-1 ring-brass/30";
    case "CONFIRMED":
      return "bg-success-soft text-success ring-1 ring-success/25";
    case "PENDING_APPROVAL":
      return "bg-warning-soft text-warning ring-1 ring-warning/25";
    case "CANCELLED":
    case "REJECTED":
      return "bg-destructive/10 text-destructive ring-1 ring-destructive/20";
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

function isoDaysFromToday(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString("en-CA");
}

/** "Today" / "Tomorrow" for imminent, still-active bookings. */
function imminentLabel(booking: CustomerBooking): string | null {
  if (booking.status === "CANCELLED" || booking.status === "REJECTED") return null;
  if (booking.booking_date === isoDaysFromToday(0)) return "Today";
  if (booking.booking_date === isoDaysFromToday(1)) return "Tomorrow";
  return null;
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
  const needsPayment = booking.status === "APPROVED";
  const imminent = imminentLabel(booking);

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-2xl border bg-card shadow-sm transition-colors hover:border-primary/30",
        needsPayment ? "border-brass/45" : "border-border",
        cancelled && "opacity-85",
      )}
    >
      <div className="flex flex-col gap-4 p-3 sm:flex-row sm:items-stretch sm:p-4">
        <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-muted/80 sm:h-auto sm:min-h-32 sm:w-38 lg:w-44">
          {storedKey ? (
            <ExploreUnitImageFromStoredKey
              storedKey={storedKey}
              alt={title}
              className="block size-full min-h-0"
              imgClassName={cn("size-full object-cover", cancelled && "grayscale")}
            />
          ) : (
            <SpacePhotoPlaceholder
              className="size-full rounded-none"
              title={title}
            />
          )}
          {imminent ? (
            <span className="absolute top-2 left-2 rounded-md bg-brass px-2 py-0.5 text-[10px] font-semibold tracking-wide text-brass-foreground uppercase shadow-sm">
              {imminent}
            </span>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="min-w-0 text-base font-semibold tracking-tight text-foreground">
                <Link
                  to={bookingHref}
                  className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring/50 focus-visible:after:ring-inset"
                >
                  {title}
                </Link>
              </h3>
              <p className="shrink-0 text-base font-semibold tabular-nums text-foreground">
                {formatPrice(booking)}
              </p>
            </div>
            <span
              className={cn(
                "mt-2 inline-flex w-fit rounded-full px-2 py-0.5 text-[11px] font-medium",
                customerStatusBadgeClass(booking.status),
              )}
            >
              {customerStatusLabel(booking.status)}
            </span>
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

          {needsPayment ? (
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brass-soft px-3 py-2">
              <p className="text-xs font-medium text-brass-ink">
                Payment required to confirm this booking.
              </p>
              <Button asChild size="sm">
                <Link to={`${bookingHref}#booking-billing`}>Pay now</Link>
              </Button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              View details
              <ChevronRight
                className="size-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden
              />
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

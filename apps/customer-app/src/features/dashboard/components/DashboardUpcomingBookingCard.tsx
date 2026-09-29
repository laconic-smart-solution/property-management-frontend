import { Clock } from "lucide-react";
import { Link } from "react-router-dom";
import type { CustomerBooking } from "@repo/booking-reservation";
import { Button, cn } from "@repo/ui";
import { exploreUnitRouteId } from "@customer-app/features/booking/lib/booking-explore-unit-id";
import {
  customerStatusLabel,
  formatSlotsRangeAmPm,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { ExploreUnitImageFromStoredKey } from "@customer-app/features/explore/components/ExploreUnitImageFromStoredKey";
import { SpacePhotoPlaceholder } from "@customer-app/features/explore/components/SpacePhotoPlaceholder";
import { useExploreUnitImageStoredKeys } from "@customer-app/shared/queries/customer-explore.query";

function formatBookingCardDateTime(booking: CustomerBooking): string {
  const d = new Date(`${booking.booking_date}T12:00:00`);
  const datePart = Number.isNaN(d.getTime())
    ? booking.booking_date
    : d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const timePart = formatSlotsRangeAmPm(booking.slots);
  return timePart ? `${datePart}, ${timePart}` : datePart;
}

function bookingUnitLabel(booking: CustomerBooking): string {
  const name = booking.unit_name?.trim();
  if (name) return name;
  return `Unit ${booking.unit_id}`;
}

function bookingLocationBadge(booking: CustomerBooking): string {
  const code = booking.unit_id?.trim();
  if (code && code.length <= 12) return code.toUpperCase();
  return "BOOKING";
}

function customerStatusBadgeClass(status: CustomerBooking["status"]): string {
  switch (status) {
    case "APPROVED":
      return "bg-amber-50 text-amber-900 ring-1 ring-amber-200";
    case "CONFIRMED":
      return "bg-teal-50 text-[#115E59] ring-1 ring-teal-200";
    case "PENDING_APPROVAL":
      return "bg-orange-50 text-[#9A3412] ring-1 ring-orange-200";
    case "CANCELLED":
    case "REJECTED":
      return "bg-red-50 text-[#991B1B] ring-1 ring-red-200";
    default:
      return "bg-muted text-muted-foreground";
  }
}

type DashboardUpcomingBookingCardProps = {
  booking: CustomerBooking;
  bookingHref: string;
};

export function DashboardUpcomingBookingCard({
  booking,
  bookingHref,
}: DashboardUpcomingBookingCardProps) {
  const { key: exploreUnitKey, enabled: exploreEnabled } =
    exploreUnitRouteId(booking);
  const unitImagesQuery = useExploreUnitImageStoredKeys(exploreUnitKey, {
    enabled: exploreEnabled,
  });
  const firstImageKey = unitImagesQuery.data?.[0];
  const title = bookingUnitLabel(booking);

  return (
    <article className="flex min-w-[260px] max-w-[280px] shrink-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="relative h-32 overflow-hidden bg-muted/80">
        {unitImagesQuery.isPending ? (
          <div className="h-full w-full animate-pulse bg-muted" aria-hidden />
        ) : firstImageKey ? (
          <ExploreUnitImageFromStoredKey
            storedKey={firstImageKey}
            alt={title}
            className="block size-full min-h-0"
            imgClassName="size-full object-cover"
          />
        ) : (
          <SpacePhotoPlaceholder className="size-full rounded-none" title={title} />
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-semibold text-foreground">
            {title}
          </h3>
          <span className="shrink-0 rounded-md bg-sky-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-800 ring-1 ring-sky-100 dark:bg-sky-950/50 dark:text-sky-100">
            {bookingLocationBadge(booking)}
          </span>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5 shrink-0" aria-hidden />
          {formatBookingCardDateTime(booking)}
        </p>
        <span
          className={cn(
            "mt-2 inline-flex w-fit rounded-full px-2 py-0.5 text-[10px] font-medium",
            customerStatusBadgeClass(booking.status),
          )}
        >
          {customerStatusLabel(booking.status)}
        </span>
        <Button asChild variant="secondary" size="sm" className="mt-4 w-full">
          <Link to={bookingHref}>Manage booking</Link>
        </Button>
      </div>
    </article>
  );
}

import { useMemo } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link } from "react-router-dom";
import { ArrowRight, Compass, RotateCcw } from "lucide-react";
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
import { useExploreUnitThumbnailMap } from "@customer-app/shared/queries/customer-explore.query";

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

function bookingUnitName(booking: CustomerBooking): string {
  const name = booking.unit_name?.trim();
  if (name) return name;
  const uId = booking.unit_id?.trim() || String(booking.prty_unit_id ?? "");
  return uId ? `Unit ${uId}` : "Booking";
}

function sortBookingsNewestFirst(bookings: CustomerBooking[]): CustomerBooking[] {
  return [...bookings].sort((a, b) => {
    const dateA = a.booking_date || a.created_at || "";
    const dateB = b.booking_date || b.created_at || "";
    if (dateA !== dateB) return dateB.localeCompare(dateA);
    return String(b.id).localeCompare(String(a.id));
  });
}

function formatPrice(booking: CustomerBooking): string {
  const amount = booking.total_price.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const code = booking.currency_code?.trim();
  return code ? `฿${amount} ${code}` : `฿${amount}`;
}

type DashboardRecentBookedUnitsProps = {
  bookings: CustomerBooking[];
  isLoading: boolean;
  appHref: (path: string) => string;
};

export function DashboardRecentBookedUnits({
  bookings,
  isLoading,
  appHref,
}: DashboardRecentBookedUnitsProps) {
  const sortedBookings = useMemo(
    () => sortBookingsNewestFirst(bookings ?? []),
    [bookings],
  );

  const unitIdsForThumbs = useMemo(() => {
    const keys = sortedBookings.map((b) => {
      const explore = exploreUnitRouteId(b);
      return explore.enabled ? explore.key : "";
    });
    return keys.filter(Boolean);
  }, [sortedBookings]);

  const thumbsQuery = useExploreUnitThumbnailMap(unitIdsForThumbs);
  const thumbMap = thumbsQuery.data ?? {};

  if (isLoading) {
    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Recently booked units
          </h2>
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-[7.5rem] animate-pulse rounded-2xl border border-border bg-card/60"
            />
          ))}
        </div>
      </section>
    );
  }

  if (sortedBookings.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-border bg-card/50 p-6 sm:p-8">
        <div className="mx-auto flex max-w-lg flex-col items-center text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Compass className="size-6" aria-hidden />
          </div>
          <h2 className="mt-4 text-base font-semibold text-foreground sm:text-lg">
            No recently booked units
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            You haven&apos;t reserved any spaces yet. Once you make a booking, your recently used units will appear here for quick access and rebooking.
          </p>
          <Button asChild className="mt-5 gap-2" size="sm">
            <Link to={appHref("explore/units")}>
              Explore available spaces
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Recently booked units
          </h2>
          <p className="text-xs text-muted-foreground">
            Quickly rebook or manage your previously reserved spaces.
          </p>
        </div>
        <Link
          to={appHref("bookings")}
          className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          View all bookings
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="max-h-[28rem] space-y-3 overflow-y-auto pr-0.5">
        {sortedBookings.map((booking) => {
          const explore = exploreUnitRouteId(booking);
          const storedKey = explore.enabled ? thumbMap[explore.key] : undefined;
          const unitName = bookingUnitName(booking);
          const explorePath = explore.enabled
            ? appHref(`explore/${explore.key}`)
            : appHref(`bookings/${booking.id}`);
          const timeLabel =
            booking.slots && booking.slots.length > 0
              ? formatSlotsRangeAmPm(booking.slots)
              : "";
          const window = resolveCustomerBookingTimeWindow(booking.slots, null);
          const durationLabel = window
            ? formatCustomerBookingDurationLabel(window.durationMinutes)
            : "";

          return (
            <article
              key={booking.id}
              className="flex gap-3 rounded-2xl border border-border bg-card p-3 shadow-sm sm:gap-4 sm:p-4"
            >
              <div className="relative size-[4.75rem] shrink-0 overflow-hidden rounded-xl bg-muted/70 sm:size-[5.5rem]">
                {storedKey ? (
                  <ExploreUnitImageFromStoredKey
                    storedKey={storedKey}
                    alt={unitName}
                    className="block size-full min-h-0"
                    imgClassName="size-full object-cover"
                  />
                ) : (
                  <SpacePhotoPlaceholder className="size-full rounded-none" label="" />
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 className="line-clamp-1 text-sm font-semibold text-foreground">
                      {unitName}
                    </h3>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-medium",
                        customerStatusBadgeClass(booking.status),
                      )}
                    >
                      {customerStatusLabel(booking.status)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {formatBookingDateLabel(booking.booking_date)}
                    {timeLabel ? ` · ${timeLabel}` : ""}
                    {durationLabel ? ` · ${durationLabel}` : ""}
                  </p>
                  <p className="mt-1 text-sm font-semibold tabular-nums text-foreground">
                    {formatPrice(booking)}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button asChild size="sm" variant="outline" className="text-xs">
                    <Link to={appHref(`bookings/${booking.id}`)}>Details</Link>
                  </Button>
                  <Button asChild size="sm" className="gap-1.5 text-xs">
                    <Link to={explorePath}>
                      <RotateCcw className="size-3.5" aria-hidden />
                      Book again
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Clock, Compass, RotateCcw } from "lucide-react";
import type { CustomerBooking } from "@repo/booking-reservation";
import { Button, cn } from "@repo/ui";
import { exploreUnitRouteId } from "@customer-app/features/booking/lib/booking-explore-unit-id";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatSlotsRangeAmPm,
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

type UniqueRecentUnit = {
  unitId: string;
  unitName: string;
  exploreUnitKey: string;
  exploreEnabled: boolean;
  latestBooking: CustomerBooking;
  totalBookingsCount: number;
};

type DashboardRecentBookedUnitsProps = {
  bookings: CustomerBooking[];
  isLoading: boolean;
  orgHref: (path: string) => string;
};

export function DashboardRecentBookedUnits({
  bookings,
  isLoading,
  orgHref,
}: DashboardRecentBookedUnitsProps) {
  // Aggregate and sort by most recent booking date
  const recentUnits = useMemo(() => {
    if (!bookings || bookings.length === 0) return [];

    // Sort bookings by date descending
    const sorted = [...bookings].sort((a, b) => {
      const dateA = a.booking_date || a.created_at || "";
      const dateB = b.booking_date || b.created_at || "";
      return dateB.localeCompare(dateA);
    });

    const unitMap = new Map<string, UniqueRecentUnit>();

    for (const b of sorted) {
      const uId = b.unit_id?.trim() || String(b.prty_unit_id ?? "");
      if (!uId) continue;

      if (!unitMap.has(uId)) {
        const { key: exploreUnitKey, enabled: exploreEnabled } = exploreUnitRouteId(b);
        const unitName = b.unit_name?.trim() || `Unit ${uId}`;
        unitMap.set(uId, {
          unitId: uId,
          unitName,
          exploreUnitKey,
          exploreEnabled,
          latestBooking: b,
          totalBookingsCount: 1,
        });
      } else {
        const existing = unitMap.get(uId)!;
        existing.totalBookingsCount += 1;
      }
    }

    return Array.from(unitMap.values()).slice(0, 4);
  }, [bookings]);

  const unitIdsForThumbs = useMemo(
    () => recentUnits.map((u) => u.exploreUnitKey).filter(Boolean),
    [recentUnits],
  );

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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-2xl border border-border bg-card/60"
            />
          ))}
        </div>
      </section>
    );
  }

  // If no recent bookings exist, show guidance telling customer where to explore units
  if (recentUnits.length === 0) {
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
          <div className="mt-4 rounded-xl bg-accent/40 px-4 py-3 text-xs text-muted-foreground">
            💡 <strong className="font-medium text-foreground">Looking for spaces?</strong> Navigate to <span className="font-medium text-foreground">Spaces</span> in the top menu or click below to discover available units.
          </div>
          <Button asChild className="mt-5 gap-2" size="sm">
            <Link to={orgHref("explore/units")}>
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
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Recently booked units
          </h2>
          <p className="text-xs text-muted-foreground">
            Quickly rebook or manage your previously reserved spaces.
          </p>
        </div>
        <Link
          to={orgHref("bookings")}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
        >
          View all bookings
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {recentUnits.map((item) => {
          const storedKey = thumbMap[item.exploreUnitKey];
          const b = item.latestBooking;
          const explorePath = item.exploreEnabled
            ? orgHref(`explore/${item.exploreUnitKey}`)
            : orgHref(`bookings/${b.id}`);

          return (
            <article
              key={item.unitId}
              className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all hover:border-primary/30 hover:shadow-md"
            >
              {/* Unit Image */}
              <div className="relative h-36 overflow-hidden bg-muted/70">
                {storedKey ? (
                  <ExploreUnitImageFromStoredKey
                    storedKey={storedKey}
                    alt={item.unitName}
                    className="block size-full min-h-0"
                    imgClassName="size-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                ) : (
                  <SpacePhotoPlaceholder
                    className="size-full rounded-none"
                    label=""
                  />
                )}
                {item.totalBookingsCount > 1 ? (
                  <span className="absolute bottom-2 left-2 rounded-md bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-sm backdrop-blur-sm">
                    Booked {item.totalBookingsCount} times
                  </span>
                ) : null}
              </div>

              {/* Unit Content */}
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="line-clamp-1 text-sm font-semibold text-foreground">
                      {item.unitName}
                    </h3>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                        customerStatusBadgeClass(b.status),
                      )}
                    >
                      {customerStatusLabel(b.status)}
                    </span>
                  </div>

                  <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                    <p className="flex items-center gap-1.5">
                      <Calendar className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden />
                      <span>Last: {formatBookingDateLabel(b.booking_date)}</span>
                    </p>
                    {b.slots && b.slots.length > 0 ? (
                      <p className="flex items-center gap-1.5">
                        <Clock className="size-3.5 shrink-0 text-muted-foreground/80" aria-hidden />
                        <span>{formatSlotsRangeAmPm(b.slots)}</span>
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 flex items-center gap-2 pt-2">
                  <Button asChild size="sm" variant="default" className="flex-1 gap-1.5 text-xs">
                    <Link to={explorePath}>
                      <RotateCcw className="size-3.5" aria-hidden />
                      Book again
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline" className="text-xs">
                    <Link to={orgHref(`bookings/${b.id}`)}>
                      Details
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

import { useDeferredValue, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CalendarPlus, CalendarX2, Compass, Search } from "lucide-react";
import { Button, Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useMyCustomerBookings } from "@customer-app/shared/queries/customer-booking.query";
import { useExploreUnitThumbnailMap } from "@customer-app/shared/queries/customer-explore.query";
import { exploreUnitRouteId } from "@customer-app/features/booking/lib/booking-explore-unit-id";
import {
  tabCancelledFilter,
  tabPastFilter,
  tabUpcomingFilter,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { BookingsListCard } from "@customer-app/features/booking/components/BookingsListCard";

type BookingTab = "all" | "upcoming" | "past" | "cancelled";

function parseBookingTab(raw: string | null): BookingTab {
  return raw === "upcoming" || raw === "past" || raw === "cancelled" ? raw : "all";
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const tabTriggerClass =
  "rounded-none border-b-2 border-transparent bg-transparent px-3 py-2.5 text-sm shadow-none data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:shadow-none";

function BookingsListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading bookings">
      {[1, 2, 3].map((n) => (
        <div
          key={n}
          className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-3 sm:flex-row sm:p-4"
        >
          <div className="h-40 w-full shrink-0 animate-pulse rounded-xl bg-muted sm:h-30 sm:w-38" />
          <div className="flex flex-1 flex-col justify-center gap-2">
            <div className="h-4 w-2/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
            <div className="h-3 w-3/5 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyBookings({
  searched,
}: {
  searched: boolean;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-12 text-center">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        {searched ? (
          <Search className="size-5" aria-hidden />
        ) : (
          <CalendarX2 className="size-5" aria-hidden />
        )}
      </div>
      <p className="mt-4 text-sm font-semibold text-foreground">
        {searched ? "No bookings match" : "No bookings yet"}
      </p>
      <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
        {searched
          ? "Try another reference or clear the search."
          : "When you reserve a space, it will show up here with photos, dates, and status."}
      </p>
      {!searched ? (
        <Button asChild size="sm" className="mt-5 gap-2">
          <Link to={appHref("explore/units")}>
            <Compass className="size-4" aria-hidden />
            Browse spaces
          </Link>
        </Button>
      ) : null}
    </div>
  );
}

function SectionHeading({ children }: { children: string }) {
  return (
    <h2 className="text-sm font-semibold tracking-tight text-foreground">
      {children}
    </h2>
  );
}

export function BookingsPage() {
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseBookingTab(searchParams.get("tab"));
  const deferredSearch = useDeferredValue(search.trim());
  const bookingsQuery = useMyCustomerBookings({
    bookingReference: deferredSearch || undefined,
  });
  const rows = (bookingsQuery.data ?? []) as CustomerBooking[];
  const loading = bookingsQuery.isPending;
  const error = bookingsQuery.isError
    ? extractApiErrorMessage(bookingsQuery.error)
    : null;

  const t = todayIso();
  const all = useMemo(
    () =>
      [...rows].sort((a, b) => b.booking_date.localeCompare(a.booking_date)),
    [rows],
  );
  const upcoming = useMemo(
    () =>
      all
        .filter((b) => tabUpcomingFilter(b) && b.booking_date >= t)
        .sort((a, b) => a.booking_date.localeCompare(b.booking_date)),
    [all, t],
  );
  const past = useMemo(
    () => all.filter((b) => tabPastFilter(b, t)),
    [all, t],
  );
  const cancelled = useMemo(() => all.filter(tabCancelledFilter), [all]);

  const unitIdsForThumbs = useMemo(() => {
    return all
      .map((b) => {
        const explore = exploreUnitRouteId(b);
        return explore.enabled ? explore.key : "";
      })
      .filter(Boolean);
  }, [all]);

  const thumbsQuery = useExploreUnitThumbnailMap(unitIdsForThumbs);
  const thumbMap = thumbsQuery.data ?? {};

  function storedKeyFor(booking: CustomerBooking): string | undefined {
    const explore = exploreUnitRouteId(booking);
    return explore.enabled ? thumbMap[explore.key] : undefined;
  }

  function renderCards(list: CustomerBooking[]) {
    return (
      <div className="space-y-3">
        {list.map((booking) => (
          <BookingsListCard
            key={booking.id}
            booking={booking}
            storedKey={storedKeyFor(booking)}
            bookingHref={appHref(`bookings/${booking.id}`)}
          />
        ))}
      </div>
    );
  }

  function renderTab(list: CustomerBooking[]) {
    if (loading) return <BookingsListSkeleton />;
    if (error) {
      return <p className="text-sm text-destructive">{error}</p>;
    }
    if (list.length === 0) {
      return <EmptyBookings searched={Boolean(deferredSearch)} />;
    }
    return renderCards(list);
  }

  function renderAllTab() {
    if (loading) return <BookingsListSkeleton />;
    if (error) {
      return <p className="text-sm text-destructive">{error}</p>;
    }
    if (all.length === 0) {
      return <EmptyBookings searched={Boolean(deferredSearch)} />;
    }
    return (
      <div className="space-y-8">
        {upcoming.length > 0 ? (
          <section className="space-y-3">
            <SectionHeading>Upcoming bookings</SectionHeading>
            {renderCards(upcoming)}
          </section>
        ) : null}
        {past.length > 0 ? (
          <section className="space-y-3">
            <SectionHeading>Past bookings</SectionHeading>
            {renderCards(past)}
          </section>
        ) : null}
        {cancelled.length > 0 ? (
          <section className="space-y-3">
            <SectionHeading>Cancelled</SectionHeading>
            {renderCards(cancelled)}
          </section>
        ) : null}
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            My bookings
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Search by reference or browse upcoming, past, and cancelled reservations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <Button asChild size="sm" variant="outline" className="shrink-0 gap-2">
            <Link to={appHref("bookings/new")}>
              <CalendarPlus className="size-4" aria-hidden />
              Book multiple
            </Link>
          </Button>
          <Button asChild size="sm" className="shrink-0 gap-2">
            <Link to={appHref("explore/units")}>
              <Compass className="size-4" aria-hidden />
              Browse spaces
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search trips, spaces, or booking reference"
          className="h-11 rounded-xl border-border bg-card pl-10 pr-3 shadow-sm"
          autoComplete="off"
          aria-label="Search bookings"
        />
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setSearchParams(v === "all" ? {} : { tab: v }, { replace: true })}
        className="w-full"
      >
        <TabsList className="mb-1 h-auto w-full justify-start gap-0 rounded-none border-b border-border bg-transparent p-0">
          <TabsTrigger value="all" className={tabTriggerClass}>
            All
            <span className="ml-1.5 text-muted-foreground">({all.length})</span>
          </TabsTrigger>
          <TabsTrigger value="upcoming" className={tabTriggerClass}>
            Upcoming
            <span className="ml-1.5 text-muted-foreground">
              ({upcoming.length})
            </span>
          </TabsTrigger>
          <TabsTrigger value="past" className={tabTriggerClass}>
            Past
            <span className="ml-1.5 text-muted-foreground">({past.length})</span>
          </TabsTrigger>
          <TabsTrigger value="cancelled" className={tabTriggerClass}>
            Cancelled
            <span className="ml-1.5 text-muted-foreground">
              ({cancelled.length})
            </span>
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-5">
          {renderAllTab()}
        </TabsContent>
        <TabsContent value="upcoming" className="mt-5">
          {renderTab(upcoming)}
        </TabsContent>
        <TabsContent value="past" className="mt-5">
          {renderTab(past)}
        </TabsContent>
        <TabsContent value="cancelled" className="mt-5">
          {renderTab(cancelled)}
        </TabsContent>
      </Tabs>

      {!loading && !error && rows.length >= 500 ? (
        <p className="text-center text-xs text-muted-foreground">
          Showing the {rows.length} most recent matches. Refine with search if
          you need an older booking.
        </p>
      ) : null}
    </div>
  );
}

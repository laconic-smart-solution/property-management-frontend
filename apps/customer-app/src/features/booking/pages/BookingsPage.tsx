import { useDeferredValue, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search } from "lucide-react";
import { Input, Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { cn } from "@customer-app/lib/cn";
import { useMyCustomerBookings } from "@customer-app/shared/queries/customer-booking.query";
import {
  formatBookingDateLabel,
  formatSlotsRange,
  customerStatusLabel,
  tabCancelledFilter,
  tabPastFilter,
  tabUpcomingFilter,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function BookingsPage() {
  const { orgHref } = useCustomerOrganization();
  const [search, setSearch] = useState("");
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
      [...rows].sort((a, b) =>
        b.booking_date.localeCompare(a.booking_date),
      ),
    [rows],
  );
  const upcoming = useMemo(
    () => all.filter((b) => tabUpcomingFilter(b) && b.booking_date >= t),
    [all, t],
  );
  const past = useMemo(
    () => all.filter((b) => tabPastFilter(b, t)),
    [all, t],
  );
  const cancelled = useMemo(() => all.filter(tabCancelledFilter), [all]);

  function badgeClass(b: CustomerBooking): string {
    if (b.status === "CONFIRMED") return "bg-teal-50 text-teal-900";
    if (b.status === "APPROVED") return "bg-amber-50 text-amber-900";
    if (b.status === "PENDING_APPROVAL") return "bg-orange-50 text-orange-900";
    if (b.status === "CANCELLED" || b.status === "REJECTED")
      return "bg-red-50 text-red-900";
    return "bg-muted text-muted-foreground";
  }

  function unitTitle(b: CustomerBooking): string {
    const name = b.unit_name?.trim();
    if (name) return name;
    return b.unit_id ? `Unit ${b.unit_id}` : "Unit";
  }

  function renderList(list: CustomerBooking[]) {
    if (loading) {
      return (
        <p className="text-sm text-muted-foreground">Loading bookings…</p>
      );
    }
    if (error) {
      return <p className="text-sm text-destructive">{error}</p>;
    }
    if (list.length === 0) {
      return (
        <div className="rounded-2xl border border-dashed border-border bg-muted/20 px-4 py-10 text-center">
          <p className="text-sm font-medium text-foreground">
            No bookings match
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {deferredSearch
              ? "Try another reference or clear the search."
              : "When you book a space, it will show up here."}
          </p>
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {list.map((b) => (
          <Link
            key={b.id}
            to={orgHref(`bookings/${b.id}`)}
            className="block rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/25 hover:bg-accent/30"
          >
            <p className="text-xs text-muted-foreground">
              {formatBookingDateLabel(b.booking_date)} ·{" "}
              {formatSlotsRange(b.slots)}
            </p>
            <p className="mt-1 font-semibold text-foreground">{unitTitle(b)}</p>
            <p className="text-sm text-muted-foreground">
              Ref {b.booking_reference || b.id}
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span
                className={cn(
                  "rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ring-1 ring-black/5",
                  badgeClass(b),
                )}
              >
                {customerStatusLabel(b.status)}
              </span>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                ฿{b.total_price.toLocaleString()} {b.currency_code}
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          My bookings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Search by booking reference or browse by status.
        </p>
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
          placeholder="Search booking reference (e.g. CB-2026-000041)"
          className="h-11 rounded-xl border-border bg-card pl-10 pr-3 shadow-sm"
          autoComplete="off"
          aria-label="Search by booking reference"
        />
      </div>

      <Tabs defaultValue="all" className="w-full">
        <TabsList className="mb-1 h-auto w-full flex-wrap justify-start gap-1 rounded-xl bg-muted/50 p-1">
          <TabsTrigger
            value="all"
            className="rounded-lg px-3 py-2 text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            All
          </TabsTrigger>
          <TabsTrigger
            value="upcoming"
            className="rounded-lg px-3 py-2 text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            Upcoming
          </TabsTrigger>
          <TabsTrigger
            value="past"
            className="rounded-lg px-3 py-2 text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            Past
          </TabsTrigger>
          <TabsTrigger
            value="cancelled"
            className="rounded-lg px-3 py-2 text-sm data-[state=active]:bg-card data-[state=active]:shadow-sm"
          >
            Cancelled
          </TabsTrigger>
        </TabsList>
        <TabsContent value="all" className="mt-4 space-y-3">
          {renderList(all)}
        </TabsContent>
        <TabsContent value="upcoming" className="mt-4 space-y-3">
          {renderList(upcoming)}
        </TabsContent>
        <TabsContent value="past" className="mt-4 space-y-3">
          {renderList(past)}
        </TabsContent>
        <TabsContent value="cancelled" className="mt-4 space-y-3">
          {renderList(cancelled)}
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

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { bookingService, extractApiErrorMessage } from "@repo/booking-reservation";
import { cn } from "@customer-app/lib/cn";
import {
  formatBookingDateLabel,
  formatSlotsRange,
  customerStatusLabel,
  tabCancelledFilter,
  tabPastFilter,
  tabUpcomingFilter,
} from "@customer-app/features/booking/lib/customer-booking-display";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function BookingsPage() {
  const [rows, setRows] = useState<CustomerBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    void bookingService
      .listMyCustomerBookings()
      .then((data) => {
        if (!cancelled) {
          setRows(data);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const t = todayIso();
  const upcoming = useMemo(
    () => rows.filter((b) => tabUpcomingFilter(b) && b.booking_date >= t),
    [rows, t],
  );
  const past = useMemo(
    () => rows.filter((b) => tabPastFilter(b, t)),
    [rows, t],
  );
  const cancelled = useMemo(() => rows.filter(tabCancelledFilter), [rows]);

  function badgeClass(b: CustomerBooking): string {
    if (b.status === "CONFIRMED") return "bg-teal-50 text-teal-900";
    if (b.status === "PENDING_APPROVAL") return "bg-orange-50 text-orange-900";
    if (b.status === "CANCELLED" || b.status === "REJECTED") return "bg-red-50 text-red-900";
    return "bg-muted text-muted-foreground";
  }

  function renderList(list: CustomerBooking[]) {
    if (loading) {
      return <p className="text-sm text-muted-foreground">Loading bookings…</p>;
    }
    if (error) {
      return <p className="text-sm text-destructive">{error}</p>;
    }
    if (list.length === 0) {
      return <p className="text-sm text-muted-foreground">No bookings here yet.</p>;
    }
    return (
      <div className="space-y-3">
        {list.map((b) => (
          <Link
            key={b.id}
            to={`/bookings/${b.id}`}
            className="block rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/40"
          >
            <p className="text-xs text-muted-foreground">
              {formatBookingDateLabel(b.booking_date)} · {formatSlotsRange(b.slots)}
            </p>
            <p className="mt-1 font-semibold">Unit {b.unit_id}</p>
            <p className="text-sm text-muted-foreground">
              Ref {b.booking_reference || b.id}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-medium capitalize", badgeClass(b))}>
                {customerStatusLabel(b.status)}
              </span>
              <span className="text-sm font-semibold">
                ฿ {b.total_price.toLocaleString()} {b.currency_code}
              </span>
            </div>
          </Link>
        ))}
      </div>
    );
  }

  return (
    <Tabs defaultValue="upcoming" className="w-full">
      <TabsList className="mb-4 w-full justify-start overflow-x-auto">
        <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
        <TabsTrigger value="past">Past</TabsTrigger>
        <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
      </TabsList>
      <TabsContent value="upcoming" className="space-y-3">
        {renderList(upcoming)}
      </TabsContent>
      <TabsContent value="past" className="space-y-3">
        {renderList(past)}
      </TabsContent>
      <TabsContent value="cancelled" className="space-y-3">
        {renderList(cancelled)}
      </TabsContent>
    </Tabs>
  );
}

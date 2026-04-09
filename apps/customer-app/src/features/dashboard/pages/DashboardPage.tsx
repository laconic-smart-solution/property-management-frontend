import { useEffect, useMemo, useState } from "react";
import { Calendar, CreditCard, Plus, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { bookingService } from "@repo/booking-reservation";
import {
  MOCK_ANNOUNCEMENTS,
  MOCK_USER,
} from "@customer-app/shared/mock";
import { cn } from "@customer-app/lib/cn";
import {
  formatBookingDateLabel,
  formatSlotsRange,
  customerStatusLabel,
} from "@customer-app/features/booking/lib/customer-booking-display";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function customerStatusBadgeClass(status: CustomerBooking["status"]): string {
  switch (status) {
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

const quickActions = [
  { to: "/explore", label: "Book a space", icon: Plus },
  { to: "/bookings", label: "My bookings", icon: Calendar },
  { to: "/maintenance/new", label: "Report issue", icon: Wrench },
  { to: "/billing", label: "Payments", icon: CreditCard },
] as const;

export function DashboardPage() {
  const [bookings, setBookings] = useState<CustomerBooking[]>([]);

  useEffect(() => {
    void bookingService
      .listMyCustomerBookings()
      .then(setBookings)
      .catch(() => setBookings([]));
  }, []);

  const t = todayIso();
  const todayBooking = useMemo(
    () =>
      bookings.find(
        (b) =>
          b.booking_date === t &&
          (b.status === "CONFIRMED" || b.status === "PENDING_APPROVAL"),
      ),
    [bookings, t],
  );

  const upcomingPreview = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.booking_date >= t &&
            (b.status === "CONFIRMED" || b.status === "PENDING_APPROVAL"),
        )
        .slice(0, 3),
    [bookings, t],
  );

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <p className="text-sm text-muted-foreground">
          {MOCK_USER.firstName}, here is what is happening today.
        </p>
        {todayBooking ? (
          <div className="mt-4 rounded-xl border-l-4 border-primary bg-accent/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Today&apos;s booking
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {formatSlotsRange(todayBooking.slots)}
            </p>
            <p className="text-sm text-muted-foreground">Unit {todayBooking.unit_id}</p>
            <p className="text-sm text-muted-foreground">
              {formatBookingDateLabel(todayBooking.booking_date)}
            </p>
            <div className="mt-3 flex justify-end">
              <Button asChild size="sm" variant="default">
                <Link to={`/bookings/${todayBooking.id}`}>View booking →</Link>
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            No booking today —{" "}
            <Link to="/explore/floor-plan" className="font-medium text-primary underline-offset-4 hover:underline">
              Book a space
            </Link>
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Quick actions</h2>
        <div className="grid grid-cols-4 gap-3">
          {quickActions.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex flex-col items-center gap-2 rounded-2xl p-2 text-center transition-shadow hover:ring-2 hover:ring-primary/40"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                <a.icon className="size-6 text-foreground" aria-hidden />
              </span>
              <span className="text-[11px] font-medium leading-tight text-muted-foreground">
                {a.label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Upcoming bookings</h2>
          <Link to="/bookings" className="text-xs font-medium text-primary hover:underline">
            See all
          </Link>
        </div>
        <div className="-mx-1 flex gap-3 overflow-x-auto pb-2">
          {upcomingPreview.length === 0 ? (
            <p className="text-sm text-muted-foreground">No upcoming bookings.</p>
          ) : (
            upcomingPreview.map((b) => (
              <div
                key={b.id}
                className="min-w-[240px] shrink-0 rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <p className="text-xs text-muted-foreground">{formatBookingDateLabel(b.booking_date)}</p>
                <p className="text-sm font-semibold text-foreground">{formatSlotsRange(b.slots)}</p>
                <p className="mt-1 text-sm font-medium">Unit {b.unit_id}</p>
                <span
                  className={cn(
                    "mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize",
                    customerStatusBadgeClass(b.status),
                  )}
                >
                  {customerStatusLabel(b.status)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">Announcements</h2>
        <ul className="space-y-3">
          {MOCK_ANNOUNCEMENTS.map((a) => (
            <li
              key={a.id}
              className="rounded-2xl border border-border bg-card p-4 shadow-sm"
            >
              <p className="font-medium text-foreground">{a.title}</p>
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{a.preview}</p>
              <p className="mt-2 text-xs text-muted-foreground">{a.datePosted}</p>
              <button
                type="button"
                className="mt-2 text-sm font-medium text-primary hover:underline"
              >
                Read more
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Bookings this month</p>
          <p className="mt-1 text-2xl font-semibold">{bookings.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Lease</p>
          <p className="mt-1 text-sm font-medium">Dedicated desk · Active</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs text-amber-900/80">Outstanding</p>
          <p className="mt-1 text-2xl font-semibold text-amber-900">฿ 3,300</p>
        </div>
      </section>
    </div>
  );
}

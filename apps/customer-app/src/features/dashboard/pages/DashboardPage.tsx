import { Calendar, CreditCard, Plus, Wrench } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import {
  MOCK_ANNOUNCEMENTS,
  MOCK_TODAY_BOOKING,
  MOCK_UPCOMING_BOOKINGS,
  MOCK_USER,
  type BookingStatus,
} from "@customer-app/shared/mock";
import { cn } from "@customer-app/lib/cn";

function statusBadgeClass(status: BookingStatus): string {
  switch (status) {
    case "confirmed":
      return "bg-teal-50 text-[#115E59] ring-1 ring-teal-200";
    case "pending":
      return "bg-orange-50 text-[#9A3412] ring-1 ring-orange-200";
    case "completed":
      return "bg-stone-100 text-stone-700 ring-1 ring-stone-200";
    case "cancelled":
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
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <p className="text-sm text-muted-foreground">
          {MOCK_USER.firstName}, here is what is happening today.
        </p>
        {MOCK_TODAY_BOOKING ? (
          <div className="mt-4 rounded-xl border-l-4 border-primary bg-accent/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Today&apos;s booking
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {MOCK_TODAY_BOOKING.startTime} — {MOCK_TODAY_BOOKING.endTime}
            </p>
            <p className="text-sm text-muted-foreground">
              {MOCK_TODAY_BOOKING.unitName} · {MOCK_TODAY_BOOKING.floorLabel}
            </p>
            <p className="text-sm text-muted-foreground">{MOCK_TODAY_BOOKING.projectName}</p>
            <div className="mt-3 flex justify-end">
              <Button asChild size="sm" variant="default">
                <Link to={`/bookings/${MOCK_TODAY_BOOKING.id}`}>Check in →</Link>
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            No booking today —{" "}
            <Link to="/explore" className="font-medium text-primary underline-offset-4 hover:underline">
              Find a space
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
          {MOCK_UPCOMING_BOOKINGS.map((b) => (
            <div
              key={b.id}
              className="min-w-[240px] shrink-0 rounded-2xl border border-border bg-card p-4 shadow-sm"
            >
              <p className="text-xs text-muted-foreground">{b.dateLabel}</p>
              <p className="text-sm font-semibold text-foreground">
                {b.startTime} — {b.endTime}
              </p>
              <p className="mt-1 text-sm font-medium">{b.unitName}</p>
              <p className="text-xs text-muted-foreground">
                {b.projectName} · {b.floorLabel}
              </p>
              <span
                className={cn(
                  "mt-2 inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium capitalize",
                  statusBadgeClass(b.status),
                )}
              >
                {b.status}
              </span>
            </div>
          ))}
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
          <p className="mt-1 text-2xl font-semibold">12</p>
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

import { useMemo, useState } from "react";
import {
  Calendar,
  CreditCard,
  HandCoins,
  MessageSquare,
  Plus,
  Wrench,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import type { CustomerBooking } from "@repo/booking-reservation";
import { cn } from "@customer-app/lib/cn";
import { AnnouncementDetailDialog } from "@customer-app/features/announcements/components/AnnouncementDetailDialog";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import {
  leaseContractStatusLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { useMyCustomerBookings } from "@customer-app/shared/queries/customer-booking.query";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerHoldingDepositsPage } from "@customer-app/shared/queries/customer-holding-deposit.query";
import {
  daysUntilHoldEnd,
  formatHoldingDepositDate,
  holdingDepositUnitTitle,
} from "@customer-app/features/holding-deposits/lib/holding-deposit-view";
import { useCustomerActiveAnnouncements } from "@customer-app/shared/queries/customer-announcement.query";
import {
  completedAnnouncementActionHeadline,
  isAnnouncementActionCompleted,
  relativeTimeFromDate,
} from "@customer-app/shared/lib/customer-announcement.utils";
import {
  formatBookingDateLabel,
  formatSlotsRange,
  customerStatusLabel,
} from "@customer-app/features/booking/lib/customer-booking-display";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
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

export function DashboardPage() {
  const { orgHref } = useCustomerOrganization();
  const quickActions = [
    { to: orgHref("explore/units"), label: "Book a space", icon: Plus },
    { to: orgHref("bookings"), label: "My bookings", icon: Calendar },
    { to: orgHref("leases"), label: "My contracts", icon: Wrench },
    { to: orgHref("messages"), label: "Chat with support", icon: MessageSquare },
  ] as const;
  const [detail, setDetail] = useState<CustomerAnnouncement | null>(null);
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const bookingsQuery = useMyCustomerBookings();
  const leasesQuery = useCustomerLeaseContractsPage(1, 5);
  const holdsQuery = useCustomerHoldingDepositsPage({
    pageNumber: 1,
    pageSize: 3,
    filter: { status: "ACTIVE" },
  });
  const announcementsQuery = useCustomerActiveAnnouncements();
  const bookings = (bookingsQuery.data ?? []) as CustomerBooking[];
  const announcements: CustomerAnnouncement[] = announcementsQuery.data ?? [];

  const t = todayIso();
  const todayBooking = useMemo(
    () =>
      bookings.find(
        (b) =>
          b.booking_date === t &&
          (b.status === "CONFIRMED" ||
            b.status === "APPROVED" ||
            b.status === "PENDING_APPROVAL"),
      ),
    [bookings, t],
  );

  const upcomingPreview = useMemo(
    () =>
      bookings
        .filter(
          (b) =>
            b.booking_date >= t &&
            (b.status === "CONFIRMED" ||
              b.status === "APPROVED" ||
              b.status === "PENDING_APPROVAL"),
        )
        .slice(0, 3),
    [bookings, t],
  );

  const activeHolds = holdsQuery.data?.data ?? [];

  const dashboardAnnouncements = useMemo(
    () =>
      announcements
        .filter((a: CustomerAnnouncement) => a.priority !== "URGENT")
        .sort((a: CustomerAnnouncement, b: CustomerAnnouncement) =>
          b.publishDate.localeCompare(a.publishDate),
        )
        .slice(0, 2),
    [announcements],
  );

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <p className="text-sm text-muted-foreground">
          {user.firstName}, here is what is happening today.
        </p>
        {todayBooking ? (
          <div className="mt-4 rounded-xl border-l-4 border-primary bg-accent/60 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Today&apos;s booking
            </p>
            <p className="mt-1 text-sm font-medium text-foreground">
              {formatSlotsRange(todayBooking.slots)}
            </p>
            <p className="text-sm text-muted-foreground">
              Unit {todayBooking.unit_id}
            </p>
            <p className="text-sm text-muted-foreground">
              {formatBookingDateLabel(todayBooking.booking_date)}
            </p>
            <div className="mt-3 flex justify-end">
              <Button asChild size="sm" variant="default">
                <Link to={orgHref(`bookings/${todayBooking.id}`)}>
                  View booking →
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            No booking today —{" "}
            <Link
              to={orgHref("explore/floor-plan")}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Book a space
            </Link>
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">
          Quick actions
        </h2>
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

      {activeHolds.length > 0 ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Active unit holds</h2>
            <Link
              to={orgHref("holding-deposits")}
              className="text-xs font-medium text-primary hover:underline"
            >
              See all
            </Link>
          </div>
          <ul className="space-y-3">
            {activeHolds.map((hold) => {
              const daysLeft = daysUntilHoldEnd(hold.holdEndDate);
              return (
                <li key={hold.id}>
                  <Link
                    to={orgHref(`holding-deposits/${hold.id}`)}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-accent/20"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-200">
                      <HandCoins className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        {holdingDepositUnitTitle(hold)}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Until {formatHoldingDepositDate(hold.holdEndDate)}
                        {daysLeft != null && daysLeft >= 0
                          ? ` · ${daysLeft === 0 ? "Ends today" : `${daysLeft} day(s) left`}`
                          : null}
                      </p>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-primary">
                      Extend →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">
            Upcoming bookings
          </h2>
          <Link
            to={orgHref("bookings")}
            className="text-xs font-medium text-primary hover:underline"
          >
            See all
          </Link>
        </div>
        <div className="-mx-1 flex gap-3 overflow-x-auto pb-2">
          {upcomingPreview.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No upcoming bookings.
            </p>
          ) : (
            upcomingPreview.map((b) => (
              <div
                key={b.id}
                className="min-w-[240px] shrink-0 rounded-2xl border border-border bg-card p-4 shadow-sm"
              >
                <p className="text-xs text-muted-foreground">
                  {formatBookingDateLabel(b.booking_date)}
                </p>
                <p className="text-sm font-semibold text-foreground">
                  {formatSlotsRange(b.slots)}
                </p>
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

      {dashboardAnnouncements.length > 0 ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">
              Announcements
            </h2>
            <Link
              to={`${orgHref("notifications")}?tab=announcements`}
              className="text-xs font-medium text-[#E7AE59] hover:underline"
            >
              See all →
            </Link>
          </div>
          <ul className="space-y-3">
            {dashboardAnnouncements.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => setDetail(a)}
                  className="w-full overflow-hidden rounded-xl border border-stone-200 bg-white p-4 text-left transition-all hover:border-stone-300"
                >
                  <div className="flex items-center gap-2 text-xs">
                    {a.priority === "IMPORTANT" ? (
                      <span className="inline-flex items-center gap-1 text-orange-600">
                        <span className="size-1.5 rounded-full bg-orange-500" />
                        <span className="font-medium">Important</span>
                      </span>
                    ) : (
                      <span className="font-medium text-stone-400">Normal</span>
                    )}
                    <span className="text-stone-300">·</span>
                    <span className="text-stone-400">
                      {relativeTimeFromDate(a.publishDate)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 line-clamp-1 text-sm font-semibold text-stone-900">
                    {a.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-stone-500">
                    {a.body}
                  </p>
                  {a.requiresAction === true ? (
                    <p className="mt-2 text-[11px] font-semibold text-emerald-800">
                      {isAnnouncementActionCompleted(a)
                        ? completedAnnouncementActionHeadline(a.actionType)
                        : "Action required"}
                    </p>
                  ) : null}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Bookings this month</p>
          <p className="mt-1 text-2xl font-semibold">{bookings.length}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Contract</p>
          {leasesQuery.isPending ? (
            <p className="mt-1 text-sm text-muted-foreground">Loading…</p>
          ) : leasesQuery.data?.data?.[0] ? (
            <>
              <p className="mt-1 line-clamp-2 text-sm font-medium">
                {leaseListTitle(leasesQuery.data.data[0])}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {(() => {
                  const c = leasesQuery.data.data[0];
                  const fd = leaseFormDataForContract(c);
                  return [
                    c.status ? leaseContractStatusLabel(c.status) : null,
                    leaseListSubtitle(c, fd),
                  ]
                    .filter(Boolean)
                    .join(" · ");
                })()}
              </p>
            </>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              No contract on file
            </p>
          )}
        </div>
        {/* <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-xs text-amber-900/80">Outstanding</p>
          <p className="mt-1 text-2xl font-semibold text-amber-900">฿ 3,300</p>
        </div> */}
      </section>
      <AnnouncementDetailDialog
        announcement={detail}
        open={!!detail}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      />
    </div>
  );
}

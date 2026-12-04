import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import {
  Calendar,
  Compass,
  CreditCard,
  FileText,
  HandCoins,
  MessageSquare,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Button, showToast } from "@repo/ui";
import { extractApiErrorMessage, type CustomerBooking } from "@repo/booking-reservation";
import { cn } from "@customer-app/lib/cn";
import { AnnouncementDetailDialog } from "@customer-app/features/announcements/components/AnnouncementDetailDialog";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  customerGreetingName,
  toCustomerUserView,
} from "@customer-app/shared/lib/customer-user";
import { useMyCustomerBookings } from "@customer-app/shared/queries/customer-booking.query";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerRentalContractsPage } from "@customer-app/shared/queries/customer-rental-contract.query";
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
  formatSlotsRangeAmPm,
} from "@customer-app/features/booking/lib/customer-booking-display";
import { DashboardUnpaidInvoicesAlert } from "@customer-app/features/dashboard/components/DashboardUnpaidInvoicesAlert";
import { DashboardLeaseCard } from "@customer-app/features/dashboard/components/DashboardLeaseCard";
import { DashboardRentalCard } from "@customer-app/features/dashboard/components/DashboardRentalCard";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";

import {
  useCheckoutMyInvoice,
  useCustomerInvoicesPage,
  useSubmitMyInvoiceManualPayment,
} from "@customer-app/shared/queries/customer-invoice.query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import { isCustomerTaxInvoiceUnpaidForModifyCancel } from "@customer-app/shared/types/customer-invoice.types";
import {
  openPayniCheckoutWindow,
  watchPayniInvoicePaid,
} from "@customer-app/shared/utils/payni-checkout";

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function currentYearMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function previousYearMonth(): string {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function isUpcomingBooking(b: CustomerBooking, today: string): boolean {
  return (
    b.booking_date >= today &&
    (b.status === "CONFIRMED" ||
      b.status === "APPROVED" ||
      b.status === "PENDING_APPROVAL")
  );
}

function bookingUnitLabel(booking: CustomerBooking): string {
  const name = booking.unit_name?.trim();
  if (name) return name;
  return `Unit ${booking.unit_id}`;
}

function greetingPhrase(name: string | null): string {
  const hour = new Date().getHours();
  const part =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}

function todayDateLabel(): string {
  return new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function DashboardPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const quickActions = [
    { to: appHref("bookings"), label: "My bookings", hint: "Upcoming and past visits", icon: Calendar },
    { to: appHref("leases"), label: "My spaces", hint: "Agreements and renewals", icon: FileText },
    { to: appHref("invoices"), label: "Invoices", hint: "Pay and download receipts", icon: CreditCard },
    { to: appHref("messages"), label: "Messages", hint: "Chat with the property team", icon: MessageSquare },
  ];

  const [detail, setDetail] = useState<CustomerAnnouncement | null>(null);
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const bookingsQuery = useMyCustomerBookings();
  const leasesQuery = useCustomerLeaseContractsPage(1, 20);
  const rentalsQuery = useCustomerRentalContractsPage(1, 20);
  const holdsQuery = useCustomerHoldingDepositsPage({
    pageNumber: 1,
    pageSize: 20,
    filter: { status: "ACTIVE" },
  });
  const announcementsQuery = useCustomerActiveAnnouncements();
  const invoicesPageQuery = useCustomerInvoicesPage({
    pageNumber: 1,
    pageSize: 20,
  });
  const checkoutInvoiceMutation = useCheckoutMyInvoice();
  const manualPaymentMutation = useSubmitMyInvoiceManualPayment();
  const bookings = (bookingsQuery.data ?? []) as CustomerBooking[];
  const announcements: CustomerAnnouncement[] = announcementsQuery.data ?? [];

  const unpaidIssuedInvoices = useMemo(() => {
    const rows = invoicesPageQuery.data?.data ?? [];
    const unpaid = rows.filter((r) =>
      isCustomerTaxInvoiceUnpaidForModifyCancel(r.status),
    );
    return [...unpaid].sort((a, b) => {
      const ao = a.status === "OVERDUE" ? 0 : 1;
      const bo = b.status === "OVERDUE" ? 0 : 1;
      if (ao !== bo) return ao - bo;
      const ad = a.documentDate?.trim() || "9999-12-31";
      const bd = b.documentDate?.trim() || "9999-12-31";
      return ad.localeCompare(bd);
    });
  }, [invoicesPageQuery.data?.data]);

  async function payNowInvoice(inv: CustomerTaxInvoiceListItem) {
    try {
      const checkout = await checkoutInvoiceMutation.mutateAsync({
        invoiceId: inv.id,
      });
      if (checkout.redirectUrl?.trim()) {
        const popup = openPayniCheckoutWindow(checkout.redirectUrl);
        showToast.success({ title: "Complete payment in the Payni window" });
        watchPayniInvoicePaid({
          invoiceId: inv.id,
          popup,
          onPaid: () => {
            showToast.success({ title: "Payment received" });
            void qc.invalidateQueries({ queryKey: customerKeys.all });
          },
        });
      } else {
        showToast.error({
          title: "Payment link not ready",
          description:
            "We could not open the payment page. Try again shortly or contact support.",
        });
      }
    } catch (e: unknown) {
      showToast.error({
        title: "Could not start payment",
        description: extractApiErrorMessage(e),
      });
    }
  }

  const t = todayIso();
  const ym = currentYearMonth();
  const prevYm = previousYearMonth();

  const upcomingBookings = useMemo(
    () => bookings.filter((b) => isUpcomingBooking(b, t)).slice(0, 6),
    [bookings, t],
  );

  const bookingsThisMonth = useMemo(
    () => bookings.filter((b) => b.booking_date.startsWith(ym)),
    [bookings, ym],
  );

  const bookingsLastMonth = useMemo(
    () => bookings.filter((b) => b.booking_date.startsWith(prevYm)),
    [bookings, prevYm],
  );

  const monthDelta = bookingsThisMonth.length - bookingsLastMonth.length;
  const nextVisit = [...upcomingBookings].sort((a, b) =>
    a.booking_date.localeCompare(b.booking_date),
  )[0];

  const activeHolds = holdsQuery.data?.data ?? [];

  const actionAnnouncements = useMemo(
    () =>
      announcements.filter(
        (a) => a.requiresAction === true && !isAnnouncementActionCompleted(a),
      ),
    [announcements],
  );

  const dashboardAnnouncements = useMemo(
    () =>
      announcements
        .filter((a: CustomerAnnouncement) => a.priority !== "URGENT")
        .sort((a: CustomerAnnouncement, b: CustomerAnnouncement) =>
          b.publishDate.localeCompare(a.publishDate),
        )
        .slice(0, 3),
    [announcements],
  );

  const primaryContract = leasesQuery.data?.data?.[0];

  const neverBooked = bookingsQuery.isSuccess && bookings.length === 0;

  const greetName = customerGreetingName(user);
  const unpaidTotal = unpaidIssuedInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const overdueCount = unpaidIssuedInvoices.filter((i) => i.status === "OVERDUE").length;

  const primaryRental = rentalsQuery.data?.data?.[0];
  const leasesLoading = leasesQuery.isLoading;
  const leasesError = leasesQuery.isError;
  const rentalsLoading = rentalsQuery.isLoading;
  const rentalsError = rentalsQuery.isError;

  const needsAttention =
    unpaidIssuedInvoices.length > 0 ||
    upcomingBookings.length > 0 ||
    Boolean(activeHolds[0] || actionAnnouncements[0]);
  const forTodayExtras = Boolean(activeHolds[0] || actionAnnouncements[0]);

  return (
    <div className="space-y-4 pb-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{todayDateLabel()}</p>
          <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {greetingPhrase(greetName)}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            {neverBooked
              ? "Ready when you are. Browse a space and book your first visit."
              : needsAttention
                ? "Here's what needs attention and what's coming up."
                : "You're all caught up. Nothing needs attention right now."}
          </p>
        </div>
        <Button asChild className="shrink-0 gap-2 self-start sm:self-end">
          <Link to={appHref("explore/units")}>
            <Compass className="size-4" aria-hidden />
            {neverBooked ? "Book your first space" : "Browse spaces"}
          </Link>
        </Button>
      </header>

      {nextVisit ? (
        <section className="overflow-hidden rounded-2xl border border-brass/35 bg-card shadow-md">
          <div className="h-1 w-full bg-linear-to-r from-brass/70 via-brass to-brass/70" />
          <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-brass-ink uppercase">
                Next visit
              </p>
              <p className="mt-1 truncate text-lg font-semibold text-foreground">
                {bookingUnitLabel(nextVisit)}
              </p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                {nextVisit.booking_date === t
                  ? "Today"
                  : formatBookingDateLabel(nextVisit.booking_date)}
                {nextVisit.slots?.length ? " · " + formatSlotsRangeAmPm(nextVisit.slots) : ""}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {nextVisit.status === "APPROVED" ? (
                <Button asChild className="gap-2">
                  <Link to={appHref("bookings/" + nextVisit.id) + "#booking-billing"}>
                    Pay to confirm
                  </Link>
                </Button>
              ) : null}
              <Button asChild variant="outline">
                <Link to={appHref("bookings/" + nextVisit.id)}>View booking</Link>
              </Button>
            </div>
          </div>
        </section>
      ) : null}

      <section
        className="grid overflow-hidden rounded-2xl border border-border bg-card shadow-sm sm:grid-cols-2 lg:grid-cols-4"
        aria-label="At a glance"
      >
        <KpiCell
          to={appHref("bookings") + "?tab=upcoming"}
          accent="bg-sky-500"
          label="Upcoming"
          value={String(upcomingBookings.length)}
          hint={
            upcomingBookings.length === 1
              ? "1 visit scheduled"
              : upcomingBookings.length + " visits scheduled"
          }
        />
        <KpiCell
          to={appHref("invoices")}
          accent={overdueCount > 0 ? "bg-red-500" : "bg-amber-500"}
          label="Unpaid invoices"
          value={unpaidIssuedInvoices.length === 0 ? "0" : "฿" + formatBaht(unpaidTotal)}
          hint={
            unpaidIssuedInvoices.length === 0
              ? "All paid"
              : overdueCount > 0
                ? overdueCount + " overdue"
                : unpaidIssuedInvoices.length + " awaiting payment"
          }
        />
        <KpiCell
          to={appHref("holding-deposits")}
          accent="bg-emerald-500"
          label="Active holds"
          value={String(activeHolds.length)}
          hint={
            activeHolds.length === 0
              ? "No unit on hold"
              : activeHolds.length +
                " holding deposit" +
                (activeHolds.length === 1 ? "" : "s")
          }
        />
        <KpiCell
          to={appHref("bookings") + "?tab=all"}
          accent="bg-violet-500"
          label="This month"
          value={String(bookingsThisMonth.length)}
          hint={
            monthDelta === 0
              ? "Same as last month"
              : (monthDelta > 0 ? "+" : "") + monthDelta + " vs last month"
          }
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2 lg:items-stretch">
        <div className="flex min-h-0 flex-col gap-4">
          {invoicesPageQuery.isLoading || unpaidIssuedInvoices.length > 0 ? (
            <DashboardUnpaidInvoicesAlert
              appHref={appHref}
              invoices={unpaidIssuedInvoices}
              isLoading={invoicesPageQuery.isLoading}
              checkoutPending={checkoutInvoiceMutation.isPending}
              manualPaymentPending={manualPaymentMutation.isPending}
              onPayNow={payNowInvoice}
            />
          ) : null}

          {forTodayExtras ? (
            <section className="rounded-2xl border border-border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                <h2 className="text-sm font-semibold text-foreground">Needs attention</h2>
              </div>
              <ul className="divide-y divide-border">
                {activeHolds[0] ? (
                  <li>
                    <Link
                      to={appHref(`holding-deposits/${activeHolds[0].id}`)}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <HandCoins className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {holdingDepositUnitTitle(activeHolds[0])}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Hold until {formatHoldingDepositDate(activeHolds[0].holdEndDate)}
                        </p>
                      </span>
                      <span className="rounded-full border border-border px-2.5 py-1 text-xs font-medium">
                        Review
                      </span>
                    </Link>
                  </li>
                ) : null}
                {actionAnnouncements[0] ? (
                  <li>
                    <button
                      type="button"
                      onClick={() => setDetail(actionAnnouncements[0]!)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/40"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-800">
                        <MessageSquare className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {actionAnnouncements[0].title}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {relativeTimeFromDate(actionAnnouncements[0].publishDate)}
                        </p>
                      </span>
                      <span className="rounded-full border border-border px-2.5 py-1 text-xs font-medium">
                        Review
                      </span>
                    </button>
                  </li>
                ) : null}
              </ul>
            </section>
          ) : null}

          <section className="rounded-2xl border border-border bg-card shadow-sm">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
              <h2 className="text-sm font-semibold text-foreground">Upcoming visits</h2>
              <Link
                to={appHref("bookings") + "?tab=upcoming"}
                className="text-xs font-medium text-primary hover:underline"
              >
                See all
              </Link>
            </div>
            {upcomingBookings.length === 0 ? (
              <div className="flex flex-1 flex-col justify-center px-4 py-6">
                <p className="text-sm font-medium text-foreground">No upcoming visits</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Book a space when you need a room.
                </p>
                <Button asChild size="sm" className="mt-3 w-fit">
                  <Link to={appHref("explore/units")}>Browse spaces</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {upcomingBookings.map((b) => (
                  <li key={b.id}>
                    <Link
                      to={appHref(`bookings/${b.id}`)}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/40"
                    >
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-700">
                        <Calendar className="size-4" aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {bookingUnitLabel(b)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {b.booking_date === t
                            ? "Today"
                            : formatBookingDateLabel(b.booking_date)}
                          {b.slots?.length
                            ? ` · ${formatSlotsRangeAmPm(b.slots)}`
                            : ""}
                        </p>
                      </span>
                      <span className="shrink-0 text-sm font-semibold tabular-nums">
                        ฿{b.total_price.toLocaleString()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="flex flex-col gap-4">
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="text-sm font-semibold text-foreground">Quick actions</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {quickActions.map((a) => (
                <Link
                  key={a.label}
                  to={a.to}
                  className="flex flex-col gap-1.5 rounded-xl border border-border bg-background px-3 py-2.5 text-left transition-colors hover:border-primary/30 hover:bg-accent/30"
                >
                  <a.icon className="size-4 text-primary" aria-hidden />
                  <span className="text-sm font-medium text-foreground">{a.label}</span>
                  <span className="text-[11px] leading-snug text-muted-foreground">
                    {a.hint}
                  </span>
                </Link>
              ))}
            </div>
          </section>

          {leasesLoading ? (
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="h-5 w-32 animate-pulse rounded bg-muted" />
              <div className="mt-4 h-16 animate-pulse rounded-lg bg-muted" />
            </section>
          ) : leasesError ? (
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="text-sm text-muted-foreground">
                Couldn&apos;t load your lease right now.
              </p>
            </section>
          ) : primaryContract ? (
            <DashboardLeaseCard
              contract={primaryContract}
              totalCount={leasesQuery.data?.totalCount ?? 1}
              onViewAll={() => navigate(appHref("leases"))}
            />
          ) : null}

          {rentalsLoading ? (
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <div className="h-5 w-32 animate-pulse rounded bg-muted" />
              <div className="mt-4 h-16 animate-pulse rounded-lg bg-muted" />
            </section>
          ) : rentalsError ? (
            <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
              <p className="text-sm text-muted-foreground">
                Couldn&apos;t load your rental right now.
              </p>
            </section>
          ) : primaryRental ? (
            <DashboardRentalCard
              rental={primaryRental}
              totalCount={rentalsQuery.data?.totalCount ?? 1}
              onViewAll={() => navigate(appHref("leases"))}
            />
          ) : null}

          {!leasesLoading && !rentalsLoading && !primaryContract && !primaryRental && !leasesError && !rentalsError ? (
            <section className="rounded-2xl border border-dashed border-border bg-card p-5 text-center shadow-sm">
              <p className="text-sm font-semibold text-foreground">No lease or rental yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Your agreement details will appear here once a contract is set up for you.
              </p>
              <Button asChild size="sm" variant="outline" className="mt-4">
                <Link to={appHref("leases")}>View contracts</Link>
              </Button>
            </section>
          ) : null}

          {dashboardAnnouncements.length > 0 ? (
            <section className="flex-1 rounded-2xl border border-border bg-card shadow-sm">
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                <h2 className="text-sm font-semibold text-foreground">Activity</h2>
                <Link
                  to={`${appHref("notifications")}?tab=announcements`}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  See all
                </Link>
              </div>
              <ul className="divide-y divide-border">
                {dashboardAnnouncements.map((a) => (
                  <li key={a.id}>
                    <button
                      type="button"
                      onClick={() => setDetail(a)}
                      className="w-full px-4 py-3 text-left transition-colors hover:bg-accent/40"
                    >
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        {a.priority === "IMPORTANT" ? (
                          <span className="font-medium text-orange-600">Important</span>
                        ) : (
                          <span>Announcement</span>
                        )}
                        <span>·</span>
                        <span>{relativeTimeFromDate(a.publishDate)}</span>
                      </div>
                      <h3 className="mt-1 line-clamp-1 text-sm font-semibold text-foreground">
                        {a.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {a.body}
                      </p>
                      {a.requiresAction === true ? (
                        <p className="mt-1.5 text-[11px] font-semibold text-emerald-800">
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
        </div>
      </div>

      {activeHolds.length > 1 ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Active unit holds</h2>
            <Link
              to={appHref("holding-deposits")}
              className="text-xs font-medium text-primary hover:underline"
            >
              See all
            </Link>
          </div>
          <ul className="space-y-3">
            {activeHolds.slice(1).map((hold) => {
              const daysLeft = daysUntilHoldEnd(hold.holdEndDate);
              return (
                <li key={hold.id}>
                  <Link
                    to={appHref(`holding-deposits/${hold.id}`)}
                    className="flex items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-accent/20"
                  >
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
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
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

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

export { DashboardPage };
export default DashboardPage;

function KpiCell({
  accent,
  label,
  value,
  hint,
  to,
}: {
  accent: string;
  label: string;
  value: string;
  hint: string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="relative px-4 py-3 text-left transition-colors hover:bg-accent/30 sm:px-5"
    >
      <span className={cn("absolute inset-x-0 top-0 h-0.5", accent)} aria-hidden />
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums tracking-tight text-foreground">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </Link>
  );
}

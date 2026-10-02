import { useMemo, useState } from "react";
import { Calendar, ChevronRight, CreditCard, FileText, HandCoins, MessageSquare, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { Button, showToast } from "@repo/ui";
import { extractApiErrorMessage, type CustomerBooking } from "@repo/booking-reservation";
import { cn } from "@customer-app/lib/cn";
import { AnnouncementDetailDialog } from "@customer-app/features/announcements/components/AnnouncementDetailDialog";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import {
  customerGreetingName,
  toCustomerUserView,
} from "@customer-app/shared/lib/customer-user";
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
import { formatSlotsRangeAmPm } from "@customer-app/features/booking/lib/customer-booking-display";
import { DashboardSpacesTeaser } from "@customer-app/features/dashboard/components/DashboardSpacesTeaser";
import { DashboardRecentBookedUnits } from "@customer-app/features/dashboard/components/DashboardRecentBookedUnits";
import { DashboardUpcomingBookingCard } from "@customer-app/features/dashboard/components/DashboardUpcomingBookingCard";
import { DashboardUnpaidInvoicesAlert } from "@customer-app/features/dashboard/components/DashboardUnpaidInvoicesAlert";
import type { CustomerAnnouncement } from "@customer-app/shared/types/customer-announcement.types";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import type { TnntLeaseContractDto } from "@customer-app/shared/types/cust-lease-api.types";
import {
  useCheckoutMyInvoice,
  useCustomerInvoicesPage,
  useSubmitMyInvoiceManualPayment,
} from "@customer-app/shared/queries/customer-invoice.query";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import { isCustomerTaxInvoiceUnpaidForModifyCancel } from "@customer-app/shared/types/customer-invoice.types";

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

function formatLeaseRenewalLine(contract: TnntLeaseContractDto): string | null {
  const fd = leaseFormDataForContract(contract);
  const end =
    contract.contractEndDate?.trim() ||
    contract.leaseEndDate?.trim() ||
    fd?.leaseEnd?.trim();
  if (!end) return null;
  const d = new Date(end.includes("T") ? end : `${end}T12:00:00`);
  if (Number.isNaN(d.getTime())) return `Renewal date: ${end}`;
  return `Renewal date: ${d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  })}`;
}

function buildWelcomeSubtitle(
  upcomingCount: number,
  activeHolds: number,
  actionAnnouncements: number,
): string {
  const parts: string[] = [];
  if (upcomingCount > 0) {
    parts.push(
      `${upcomingCount} booking${upcomingCount === 1 ? "" : "s"} scheduled`,
    );
  }
  if (activeHolds > 0) {
    parts.push(`${activeHolds} active unit hold${activeHolds === 1 ? "" : "s"}`);
  }
  if (actionAnnouncements > 0) {
    parts.push(
      `${actionAnnouncements} announcement${actionAnnouncements === 1 ? "" : "s"} needing attention`,
    );
  }
  if (parts.length === 0) {
    return "You're all caught up for today. Explore spaces or review your agreements anytime.";
  }
  return `Everything looks great today. You have ${parts.join(" and ")}.`;
}

export function DashboardPage() {
  const { orgHref } = useCustomerOrganization();
  const quickActions = [
    {
      to: orgHref("bookings"),
      label: "My bookings",
      icon: Calendar,
      iconClass: "bg-primary/15 text-primary",
    },
    {
      to: orgHref("leases"),
      label: "My contracts",
      icon: FileText,
      iconClass: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-200",
    },
    {
      to: orgHref("invoices"),
      label: "Invoices & billing",
      icon: CreditCard,
      iconClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200",
    },
    {
      to: orgHref("messages"),
      label: "Chat with support",
      icon: MessageSquare,
      iconClass: "bg-muted text-muted-foreground",
    },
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
        window.open(checkout.redirectUrl, "_blank");
        showToast.success({ title: "Redirecting to payment" });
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

  const todayBooking = useMemo(
    () => bookings.find((b) => b.booking_date === t && isUpcomingBooking(b, t)),
    [bookings, t],
  );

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
        .slice(0, 2),
    [announcements],
  );

  const primaryContract = leasesQuery.data?.data?.[0];
  const primaryContractForm = primaryContract
    ? leaseFormDataForContract(primaryContract)
    : null;
  const renewalLine = primaryContract
    ? formatLeaseRenewalLine(primaryContract)
    : null;

  /** Never booked: bookings query succeeded with an empty list (no upcoming or past). */
  const neverBooked =
    bookingsQuery.isSuccess && bookings.length === 0;

  const hasNextUpItem = Boolean(
    todayBooking || activeHolds[0] || actionAnnouncements[0],
  );

  const greetName = customerGreetingName(user);

  const welcomeSubtitle = neverBooked
    ? "Ready when you are."
    : buildWelcomeSubtitle(
        upcomingBookings.length,
        activeHolds.length,
        actionAnnouncements.length,
      );

  /**
   * TanStack Query v5: disabled queries stay `isPending` forever while `isLoading`
   * is false (isPending && isFetching). useCustomerLeaseContractsPage is disabled
   * when customerUserId is missing — never hang on "Loading…".
   */
  const leasesLoading = leasesQuery.isLoading;
  const leasesError = leasesQuery.isError;

  return (
    <div className="space-y-8">
      {invoicesPageQuery.isLoading || unpaidIssuedInvoices.length > 0 ? (
        <DashboardUnpaidInvoicesAlert
          orgHref={orgHref}
          invoices={unpaidIssuedInvoices}
          isLoading={invoicesPageQuery.isLoading}
          checkoutPending={checkoutInvoiceMutation.isPending}
          manualPaymentPending={manualPaymentMutation.isPending}
          onPayNow={payNowInvoice}
        />
      ) : null}

      <header className="flex flex-col gap-5 border-b border-border/70 pb-8 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
            Dashboard
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            {greetName ? `Welcome back, ${greetName}` : "Welcome back"}
          </h1>
          <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
            {welcomeSubtitle}
          </p>
        </div>
        {neverBooked ? (
          <Button asChild className="shrink-0 sm:mb-0.5">
            <Link to={orgHref("explore/units")}>Book your first space</Link>
          </Button>
        ) : null}
      </header>

      {!neverBooked && hasNextUpItem ? (
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <h2 className="text-sm font-semibold text-foreground">Next up</h2>
          <ul className="mt-3 divide-y divide-border/70">
            {todayBooking ? (
              <li>
                <Link
                  to={orgHref(`bookings/${todayBooking.id}`)}
                  className="flex items-center gap-3 rounded-xl py-2.5 transition-colors hover:bg-accent/40 sm:px-1"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
                    <Calendar className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {bookingUnitLabel(todayBooking)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatSlotsRangeAmPm(todayBooking.slots) || "Today"}
                    </p>
                  </span>
                  <span className="shrink-0 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Active
                  </span>
                </Link>
              </li>
            ) : null}
            {activeHolds[0] ? (
              <li>
                <Link
                  to={orgHref(`holding-deposits/${activeHolds[0].id}`)}
                  className="flex items-center gap-3 rounded-xl py-2.5 transition-colors hover:bg-accent/40 sm:px-1"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <HandCoins className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {holdingDepositUnitTitle(activeHolds[0])}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Hold until {formatHoldingDepositDate(activeHolds[0].holdEndDate)}
                    </p>
                  </span>
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    On hold
                  </span>
                </Link>
              </li>
            ) : null}
            {actionAnnouncements[0] ? (
              <li>
                <button
                  type="button"
                  onClick={() => setDetail(actionAnnouncements[0]!)}
                  className="flex w-full items-center gap-3 rounded-xl py-2.5 text-left transition-colors hover:bg-accent/40 sm:px-1"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300">
                    <MessageSquare className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">
                      {actionAnnouncements[0].title}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {relativeTimeFromDate(actionAnnouncements[0].publishDate)}
                    </p>
                  </span>
                  <span className="shrink-0 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                    Action
                  </span>
                </button>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      <DashboardRecentBookedUnits
        bookings={bookings}
        isLoading={bookingsQuery.isPending}
        orgHref={orgHref}
      />

      {/* Quick actions */}
      <section>
        <h2 className="mb-3 text-base font-semibold text-foreground">Quick actions</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quickActions.map((a) => (
            <Link
              key={a.to}
              to={a.to}
              className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-accent/20"
            >
              <span
                className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-xl",
                  a.iconClass,
                )}
              >
                <a.icon className="size-5" aria-hidden />
              </span>
              <span className="text-sm font-medium text-foreground">{a.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Upcoming bookings */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">Upcoming bookings</h2>
          <Link
            to={orgHref("bookings")}
            className="inline-flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
          >
            See all
            <ChevronRight className="size-3.5" aria-hidden />
          </Link>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 overflow-x-auto pb-2">
          {upcomingBookings.map((b) => (
            <DashboardUpcomingBookingCard
              key={b.id}
              booking={b}
              bookingHref={orgHref(`bookings/${b.id}`)}
            />
          ))}
          <Link
            to={orgHref("explore/units")}
            className="flex w-full shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center transition-colors hover:border-primary/40 hover:bg-accent/30"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/15 text-primary">
              <Plus className="size-6" aria-hidden />
            </span>
            <span className="text-sm font-semibold text-foreground">New booking</span>
            <span className="text-xs text-muted-foreground">Check availability</span>
          </Link>
        </div>
        {upcomingBookings.length === 0 && !bookingsQuery.isPending ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No upcoming bookings —{" "}
            <Link
              to={orgHref("explore/units")}
              className="font-medium text-primary hover:underline"
            >
              Book a space
            </Link>
            .
          </p>
        ) : null}
      </section>

      {activeHolds.length > 1 ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Active unit holds</h2>
            <Link
              to={orgHref("holding-deposits")}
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
                      View →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {dashboardAnnouncements.length > 0 ? (
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Announcements</h2>
            <Link
              to={`${orgHref("notifications")}?tab=announcements`}
              className="text-xs font-medium text-primary hover:underline"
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
                  className="w-full overflow-hidden rounded-xl border border-border bg-card p-4 text-left shadow-sm transition-all hover:border-primary/30"
                >
                  <div className="flex items-center gap-2 text-xs">
                    {a.priority === "IMPORTANT" ? (
                      <span className="inline-flex items-center gap-1 text-orange-600">
                        <span className="size-1.5 rounded-full bg-orange-500" />
                        <span className="font-medium">Important</span>
                      </span>
                    ) : (
                      <span className="font-medium text-muted-foreground">Normal</span>
                    )}
                    <span className="text-muted-foreground/50">·</span>
                    <span className="text-muted-foreground">
                      {relativeTimeFromDate(a.publishDate)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 line-clamp-1 text-sm font-semibold text-foreground">
                    {a.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{a.body}</p>
                  {a.requiresAction === true ? (
                    <p className="mt-2 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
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

      {/* This month stats */}
      <section className="grid gap-4 sm:grid-cols-2">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-colors hover:border-primary/25">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Bookings this month
          </p>
          <div className="mt-2 flex items-end gap-2">
            <p className="text-4xl font-semibold tabular-nums text-foreground">
              {bookingsThisMonth.length}
            </p>
            {monthDelta !== 0 ? (
              <span
                className={cn(
                  "mb-1 text-xs font-medium",
                  monthDelta > 0
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400",
                )}
              >
                {monthDelta > 0 ? "+" : ""}
                {monthDelta} vs last mo
              </span>
            ) : null}
          </div>
          <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-muted-foreground">
            {bookingsThisMonth.length > 0
              ? `${bookingsThisMonth.length} reservation${bookingsThisMonth.length === 1 ? "" : "s"} on your calendar this month.`
              : "Book a space to start filling your calendar."}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-sm transition-colors hover:border-primary/25">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Contract status
          </p>
          {leasesLoading ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading…</p>
          ) : leasesError ? (
            <>
              <p className="mt-3 text-sm text-muted-foreground">
                Couldn&apos;t load your contract right now.
              </p>
              <Button asChild size="sm" variant="outline" className="mt-4">
                <Link to={orgHref("leases")}>View contracts</Link>
              </Button>
            </>
          ) : primaryContract ? (
            <>
              <p className="mt-3 flex items-center gap-2 text-lg font-semibold text-foreground">
                <span className="size-2 rounded-full bg-primary" aria-hidden />
                {primaryContract.status
                  ? `${leaseContractStatusLabel(primaryContract.status)}: ${leaseListTitle(primaryContract)}`
                  : leaseListTitle(primaryContract)}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {renewalLine ??
                  leaseListSubtitle(primaryContract, primaryContractForm)}
              </p>
              <Button asChild size="sm" variant="outline" className="mt-4">
                <Link to={orgHref(`leases/${primaryContract.id}`)}>View agreement</Link>
              </Button>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm text-muted-foreground">
                No contract on file yet.
              </p>
              <Button asChild size="sm" variant="outline" className="mt-4">
                <Link to={orgHref("leases")}>View contracts</Link>
              </Button>
            </>
          )}
        </div>
      </section>

      <DashboardSpacesTeaser />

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
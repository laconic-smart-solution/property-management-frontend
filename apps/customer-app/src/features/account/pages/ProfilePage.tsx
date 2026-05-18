import { useMemo, type ComponentType } from "react";
import {
  Bell,
  CalendarDays,
  ChevronRight,
  FileText,
  HandCoins,
  LayoutDashboard,
  MapPin,
  MessageSquare,
  Receipt,
  Shield,
  User,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { cn } from "@customer-app/lib/cn";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";
import { useMyCustomerBookings } from "@customer-app/shared/queries/customer-booking.query";
import { useCustomerHoldingDepositsPage } from "@customer-app/shared/queries/customer-holding-deposit.query";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import { customerOrganizationDisplayName } from "@customer-app/shared/lib/customer-org-brand";
import type { CustomerBooking } from "@repo/booking-reservation";

type SettingsLinkProps = {
  to: string;
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  iconClassName: string;
};

function SettingsLink({
  to,
  title,
  description,
  icon: Icon,
  iconClassName,
}: SettingsLinkProps) {
  return (
    <li>
      <Link
        to={to}
        className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-accent/50"
      >
        <span
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
            iconClassName,
          )}
        >
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </span>
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Link>
    </li>
  );
}

type QuickLinkProps = {
  to: string;
  label: string;
  hint?: string;
  icon: ComponentType<{ className?: string }>;
  iconClassName: string;
};

function QuickLink({
  to,
  label,
  hint,
  icon: Icon,
  iconClassName,
}: QuickLinkProps) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 rounded-xl border border-border/80 bg-muted/20 p-3 transition-colors hover:border-primary/25 hover:bg-accent/40"
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          iconClassName,
        )}
      >
        <Icon className="size-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      </span>
      <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function isUpcomingBooking(b: CustomerBooking, today: string): boolean {
  return (
    b.booking_date >= today &&
    (b.status === "CONFIRMED" ||
      b.status === "APPROVED" ||
      b.status === "PENDING_APPROVAL")
  );
}

export function ProfilePage() {
  const { orgHref, organization, organizationCode } = useCustomerOrganization();
  const session = useAuthSession();
  const user = toCustomerUserView(session);
  const t = todayIso();

  const orgBrandName = customerOrganizationDisplayName(
    organization,
    organizationCode,
  );

  const bookingsQuery = useMyCustomerBookings();
  const holdsQuery = useCustomerHoldingDepositsPage({
    pageNumber: 1,
    pageSize: 1,
    filter: { status: "ACTIVE" },
  });
  const leasesQuery = useCustomerLeaseContractsPage(1, 1);

  const upcomingBookings = useMemo(() => {
    const bookings = (bookingsQuery.data ?? []) as CustomerBooking[];
    return bookings.filter((b) => isUpcomingBooking(b, t)).length;
  }, [bookingsQuery.data, t]);

  const activeHolds = holdsQuery.data?.totalCount ?? 0;
  const contractCount = leasesQuery.data?.totalCount ?? 0;

  const accountSettings: SettingsLinkProps[] = [
    {
      to: orgHref("profile/edit"),
      title: "Profile info",
      description: "Name, email, and contact details",
      icon: User,
      iconClassName: "bg-primary/15 text-primary",
    },
    {
      to: orgHref("profile/notifications"),
      title: "Notification preferences",
      description: "Alerts and email updates",
      icon: Bell,
      iconClassName: "bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-200",
    },
    {
      to: orgHref("profile/documents"),
      title: "Documents",
      description: "Leases, IDs, and uploaded files",
      icon: FileText,
      iconClassName: "bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-200",
    },
    {
      to: orgHref("profile/edit"),
      title: "Security",
      description: "Password and sign-in via your account provider",
      icon: Shield,
      iconClassName: "bg-muted text-muted-foreground",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-10">
      <section className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="h-24 w-24 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-border"
            />
          ) : (
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-2xl font-bold text-primary shadow-sm ring-1 ring-border">
              {user.initials}
            </div>
          )}
          <div className="text-center sm:text-left">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {user.fullName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
              <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                Customer account
              </span>
              {user.phone !== "—" ? (
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                  {user.phone}
                </span>
              ) : null}
            </div>
          </div>
        </div>
        <Button asChild variant="outline" className="shrink-0 self-center sm:self-auto">
          <Link to={orgHref("profile/edit")}>Edit profile</Link>
        </Button>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          <h2 className="text-base font-semibold text-foreground">Account settings</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Manage your details and how we reach you.
          </p>
          <ul className="mt-4 space-y-1">
            {accountSettings.map((item) => (
              <SettingsLink key={`${item.to}-${item.title}`} {...item} />
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Quick access</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Jump to the parts of {orgBrandName} you use most.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <QuickLink
                to={orgHref("dashboard")}
                label="Dashboard"
                hint="Overview and shortcuts"
                icon={LayoutDashboard}
                iconClassName="bg-primary/15 text-primary"
              />
              <QuickLink
                to={orgHref("explore/units")}
                label="Browse spaces"
                hint="Book or rent a unit"
                icon={MapPin}
                iconClassName="bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
              />
              <QuickLink
                to={orgHref("bookings")}
                label="My bookings"
                hint={
                  upcomingBookings > 0
                    ? `${upcomingBookings} upcoming`
                    : "View and manage reservations"
                }
                icon={CalendarDays}
                iconClassName="bg-sky-100 text-sky-700 dark:bg-sky-950/50 dark:text-sky-200"
              />
              <QuickLink
                to={orgHref("leases")}
                label="My contracts"
                hint={
                  contractCount > 0
                    ? `${contractCount} on file`
                    : "Leases and service agreements"
                }
                icon={FileText}
                iconClassName="bg-muted text-muted-foreground"
              />
              <QuickLink
                to={orgHref("holding-deposits")}
                label="Holding deposits"
                hint={
                  activeHolds > 0 ? `${activeHolds} active hold` : "Unit hold requests"
                }
                icon={HandCoins}
                iconClassName="bg-teal-100 text-teal-800 dark:bg-teal-950/40 dark:text-teal-200"
              />
              <QuickLink
                to={orgHref("invoices")}
                label="Invoices"
                hint="Billing history"
                icon={Receipt}
                iconClassName="bg-orange-100 text-orange-800 dark:bg-orange-950/40 dark:text-orange-200"
              />
            </div>
          </section>

          <section className="rounded-2xl border border-sky-200/80 bg-sky-50/80 p-5 shadow-sm dark:border-sky-900/50 dark:bg-sky-950/30 sm:p-6">
            <h2 className="text-base font-semibold text-foreground">Support</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Questions about your account, a booking, or a lease? Message our team and
              we will get back to you.
            </p>
            <Button asChild className="mt-4 gap-2 bg-card text-foreground hover:bg-card/90">
              <Link to={orgHref("messages")}>
                <MessageSquare className="size-4" aria-hidden />
                Contact support
              </Link>
            </Button>
          </section>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Profile details are synced from your sign-in account. Contract and billing
        information is available under{" "}
        <Link to={orgHref("leases")} className="font-medium text-primary hover:underline">
          My contracts
        </Link>{" "}
        and{" "}
        <Link to={orgHref("invoices")} className="font-medium text-primary hover:underline">
          Invoices
        </Link>
        .
      </p>
    </div>
  );
}

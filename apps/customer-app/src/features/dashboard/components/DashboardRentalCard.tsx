import { useState } from "react";
import { ArrowRight, CalendarClock, Home, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { cn } from "@customer-app/lib/cn";
import { appHref } from "@customer-app/shared/lib/app-href";
import { RequestServiceDialog } from "@customer-app/features/service-request/components/RequestServiceDialog";
import type { CustRentalContractDto } from "@customer-app/shared/types/cust-rental-api.types";
import {
  humanizeRentalBillingCycle,
  rentalContractLifecycleStatus,
  rentalContractPeriodLabel,
  rentalContractRentLabel,
  rentalContractStatusBadgeClass,
  rentalContractStatusLabel,
} from "@customer-app/features/leases/lib/rental-contract-view";

/** Whole days from today to an ISO date (negative when already passed). */
function daysUntil(iso: string): number | null {
  const end = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Math.round((end.getTime() - today.getTime()) / 86_400_000);
}

function EndCountdown({ endIso }: { endIso: string }) {
  const days = daysUntil(endIso);
  if (days == null) return null;

  const tone =
    days < 0
      ? "text-red-700 dark:text-red-300"
      : days <= 60
        ? "text-amber-700 dark:text-amber-300"
        : "text-muted-foreground";

  const label =
    days < 0
      ? `Ended ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`
      : days === 0
        ? "Ends today"
        : `${days} day${days === 1 ? "" : "s"} left`;

  return <span className={cn("text-xs font-medium", tone)}>{label}</span>;
}

type DashboardRentalCardProps = {
  rental: CustRentalContractDto;
  /** Total rentals on the account; more than one shows a link to the rest. */
  totalCount: number;
  onViewAll: () => void;
};

export function DashboardRentalCard({
  rental,
  totalCount,
  onViewAll,
}: DashboardRentalCardProps) {
  const [requestOpen, setRequestOpen] = useState(false);
  const status = rentalContractLifecycleStatus(rental);
  const cycle = humanizeRentalBillingCycle(rental.billingCycle);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-200">
            <Home className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Your rental
            </p>
            <h2 className="mt-0.5 truncate text-base font-semibold text-foreground">
              Rental agreement #{rental.id}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {cycle ? `${cycle} billing` : "Billing not specified"}
              {rental.renew ? " · Renewable" : rental.renew === false ? " · Not renewable" : ""}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
            rentalContractStatusBadgeClass(status),
          )}
        >
          {rentalContractStatusLabel(status)}
        </span>
      </div>

      <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-4 sm:p-5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarClock className="size-3.5" aria-hidden />
            Term
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-foreground">
            {rentalContractPeriodLabel(rental)}
          </dd>
          {rental.contractEndDate ? (
            <dd className="mt-1">
              <EndCountdown endIso={rental.contractEndDate} />
            </dd>
          ) : null}
        </div>
        <div className="p-4 sm:p-5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Wallet className="size-3.5" aria-hidden />
            Payment
          </dt>
          <dd className="mt-1.5 text-sm font-semibold tabular-nums text-foreground">
            {rentalContractRentLabel(rental)}
          </dd>
        </div>
        <div className="p-4 sm:p-5">
          <dt className="text-xs font-medium text-muted-foreground">Cancellation</dt>
          <dd className="mt-1.5 text-sm font-semibold text-foreground">
            {rental.cancellationNoticePeriod
              ? `${rental.cancellationNoticePeriod}-day notice`
              : "Not specified"}
          </dd>
        </div>
      </dl>

      <div className="flex flex-col gap-2 border-t border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        {totalCount > 1 ? (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-primary hover:underline"
          >
            +{totalCount - 1} more rental{totalCount - 1 === 1 ? "" : "s"}
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">
            Agreement, terms and documents
          </span>
        )}
        <div className="flex items-center gap-2">
          {rental.organizationId != null ? (
            <Button asChild size="sm" variant="outline" className="gap-1.5">
              <Link to={appHref(`messages?org=${rental.organizationId}`)}>Chat</Link>
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5"
            onClick={() => setRequestOpen(true)}
          >
            Request a service
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link to={appHref(`leases/rental/${rental.id}`)}>
              View rental
              <ArrowRight className="size-3.5" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
      <RequestServiceDialog
        open={requestOpen}
        onOpenChange={setRequestOpen}
        sourceType="RENTAL_CONTRACT"
        sourceId={rental.id}
        unitLabel={`rental #${rental.id}`}
      />
    </section>
  );
}

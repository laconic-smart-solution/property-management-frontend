import { ArrowRight, CalendarClock, FileText, Wallet } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@repo/ui";
import { cn } from "@customer-app/lib/cn";
import { appHref } from "@customer-app/shared/lib/app-href";
import type { TnntLeaseContractDto } from "@customer-app/shared/types/cust-lease-api.types";
import {
  leaseContractPeriodLabel,
  leaseContractRentLabel,
  leaseContractStatusBadgeClass,
  leaseContractStatusLabel,
  leaseDepositLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";

function contractEndIso(contract: TnntLeaseContractDto): string | null {
  const fd = leaseFormDataForContract(contract);
  return (
    contract.contractEndDate?.trim() ||
    contract.leaseEndDate?.trim() ||
    fd?.leaseEnd?.trim() ||
    null
  );
}

/** Whole days from today to the contract end date (negative when already ended). */
function daysUntilEnd(endIso: string): number | null {
  const end = new Date(endIso.includes("T") ? endIso : `${endIso}T12:00:00`);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Math.round((end.getTime() - today.getTime()) / 86_400_000);
}

function formatEndDate(endIso: string): string {
  const d = new Date(endIso.includes("T") ? endIso : `${endIso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return endIso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function EndCountdown({ endIso }: { endIso: string }) {
  const days = daysUntilEnd(endIso);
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

type DashboardLeaseCardProps = {
  contract: TnntLeaseContractDto;
  /** Total contracts on the account; more than one shows a link to the rest. */
  totalCount: number;
  onViewAll: () => void;
};

export function DashboardLeaseCard({
  contract,
  totalCount,
  onViewAll,
}: DashboardLeaseCardProps) {
  const form = leaseFormDataForContract(contract);
  const endIso = contractEndIso(contract);
  const deposit = leaseDepositLabel(contract, form);

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="flex items-start justify-between gap-3 border-b border-border p-4 sm:p-5">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileText className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Your lease
            </p>
            <h2 className="mt-0.5 truncate text-base font-semibold text-foreground">
              {leaseListTitle(contract)}
            </h2>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {leaseListSubtitle(contract, form)}
            </p>
          </div>
        </div>
        {contract.status ? (
          <span
            className={cn(
              "shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
              leaseContractStatusBadgeClass(contract.status),
            )}
          >
            {leaseContractStatusLabel(contract.status)}
          </span>
        ) : null}
      </div>

      <dl className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-4 sm:p-5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <CalendarClock className="size-3.5" aria-hidden />
            Term
          </dt>
          <dd className="mt-1.5 text-sm font-semibold text-foreground">
            {leaseContractPeriodLabel(contract, form)}
          </dd>
          {endIso ? (
            <dd className="mt-1">
              <EndCountdown endIso={endIso} />
              <span className="sr-only"> ({formatEndDate(endIso)})</span>
            </dd>
          ) : null}
        </div>
        <div className="p-4 sm:p-5">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Wallet className="size-3.5" aria-hidden />
            Payment
          </dt>
          <dd className="mt-1.5 text-sm font-semibold tabular-nums text-foreground">
            {leaseContractRentLabel(contract, form)}
          </dd>
          {deposit ? (
            <dd className="mt-1 text-xs text-muted-foreground">Deposit {deposit}</dd>
          ) : null}
        </div>
        <div className="p-4 sm:p-5">
          <dt className="text-xs font-medium text-muted-foreground">Renewal</dt>
          <dd className="mt-1.5 text-sm font-semibold text-foreground">
            {contract.renew === true
              ? "Renewable"
              : contract.renew === false
                ? "Not renewable"
                : "Not specified"}
          </dd>
          {contract.cancellationNoticePeriod ? (
            <dd className="mt-1 text-xs text-muted-foreground">
              {contract.cancellationNoticePeriod}-day cancellation notice
            </dd>
          ) : null}
        </div>
      </dl>

      <div className="flex flex-col gap-2 border-t border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        {totalCount > 1 ? (
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium text-primary hover:underline"
          >
            +{totalCount - 1} more contract{totalCount - 1 === 1 ? "" : "s"}
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">
            Agreement, terms and documents
          </span>
        )}
        <Button asChild size="sm" className="gap-1.5">
          <Link to={appHref(`leases/${contract.id}`)}>
            View agreement
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </Button>
      </div>
    </section>
  );
}

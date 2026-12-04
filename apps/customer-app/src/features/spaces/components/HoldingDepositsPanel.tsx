import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, HandCoins } from "lucide-react";
import { Button, Skeleton, cn } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useCustomerHoldingDepositsPage } from "@customer-app/shared/queries/customer-holding-deposit.query";
import type { CustomerHoldingDepositStatus } from "@customer-app/shared/types/customer-holding-deposit.types";
import {
  daysUntilHoldEnd,
  formatBaht,
  formatHoldingDepositDate,
  holdingDepositLocationSubtitle,
  holdingDepositStatusBadgeClass,
  holdingDepositStatusLabel,
  holdingDepositUnitTitle,
} from "@customer-app/features/holding-deposits/lib/holding-deposit-view";

type StatusFilter = CustomerHoldingDepositStatus | undefined;

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: undefined, label: "All" },
  { value: "ACTIVE", label: "On hold" },
  { value: "SIGNED", label: "Signed" },
  { value: "FORFEITED", label: "Forfeited" },
  { value: "CANCELLED", label: "Cancelled" },
];

const PAGE_SIZE = 15;

/** My Spaces → Holding deposits tab. */
export function HoldingDepositsPanel() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(undefined);

  const listQuery = useCustomerHoldingDepositsPage({
    pageNumber: page,
    pageSize: PAGE_SIZE,
    filter: statusFilter ? { status: statusFilter } : undefined,
  });

  const rows = listQuery.data?.data ?? [];
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);
  const error = listQuery.isError ? extractApiErrorMessage(listQuery.error) : null;

  return (
    <div className="space-y-4">
      <p className="rounded-xl border border-dashed border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        A holding deposit reserves a space for a limited period. Extend an active hold from
        its detail page before it expires.
      </p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter holds by status">
        {STATUS_FILTERS.map((f) => (
          <Button
            key={f.label}
            type="button"
            size="sm"
            variant={statusFilter === f.value ? "default" : "outline"}
            className="rounded-full"
            onClick={() => {
              setStatusFilter(f.value);
              setPage(1);
            }}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {listQuery.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : rows.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <HandCoins className="mx-auto size-9 text-muted-foreground/60" aria-hidden />
          <p className="mt-3 text-sm font-medium text-foreground">No holding deposits</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Found a space you like? Request a hold from its page to reserve it.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to={appHref("explore/units")}>Explore spaces</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => {
            const daysLeft = daysUntilHoldEnd(row.holdEndDate);
            const expiringSoon =
              row.status === "ACTIVE" && daysLeft != null && daysLeft >= 0 && daysLeft <= 3;
            return (
              <li key={row.id}>
                <Link
                  to={appHref(`holding-deposits/${row.id}`)}
                  className="group flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-accent/20 sm:p-5"
                >
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <HandCoins className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {row.documentRef?.trim() || `Agreement #${row.id}`}
                    </p>
                    <p className="mt-1 text-base font-semibold tracking-tight text-foreground">
                      {holdingDepositUnitTitle(row)}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      {holdingDepositLocationSubtitle(row)}
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Hold until {formatHoldingDepositDate(row.holdEndDate)}
                      {row.status === "ACTIVE" && daysLeft != null ? (
                        <span
                          className={cn("ml-1 font-semibold", expiringSoon && "text-warning")}
                        >
                          ·{" "}
                          {daysLeft < 0
                            ? "Expired"
                            : daysLeft === 0
                              ? "Ends today"
                              : `${daysLeft} day(s) left`}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end justify-between gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
                        holdingDepositStatusBadgeClass(row.status),
                      )}
                    >
                      {holdingDepositStatusLabel(row.status)}
                    </span>
                    <span className="text-sm font-semibold tabular-nums text-foreground">
                      {formatBaht(row.depositAmount)}
                    </span>
                    <ChevronRight
                      className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      aria-hidden
                    />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1 || listQuery.isFetching}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages || listQuery.isFetching}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}

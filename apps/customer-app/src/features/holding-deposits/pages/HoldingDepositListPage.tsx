import { useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link } from "react-router-dom";
import { ChevronRight, HandCoins } from "lucide-react";
import { Button, Skeleton, cn } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";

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

export function HoldingDepositListPage() {  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(undefined);
  const pageSize = 15;

  const listQuery = useCustomerHoldingDepositsPage({
    pageNumber: page,
    pageSize,
    filter: statusFilter ? { status: statusFilter } : undefined,
  });

  const rows = listQuery.data?.data ?? [];
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);
  const error = listQuery.isError ? extractApiErrorMessage(listQuery.error) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Reservations</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <HandCoins className="size-7 text-primary" aria-hidden />
            Holding deposits
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Unit hold agreements linked to your account. Extend an active hold before it
            expires when you need more time.
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-dashed border-border/80 bg-muted/20 px-4 py-3">
        <p className="text-xs text-muted-foreground">
          Holds reserve a unit for a limited period. Request an extension from the agreement
          detail while your hold is still active.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-2">
        {STATUS_FILTERS.map((f) => (
          <Button
            key={f.label}
            type="button"
            size="sm"
            variant={statusFilter === f.value ? "default" : "ghost"}
            onClick={() => {
              setStatusFilter(f.value);
              setPage(1);
            }}
          >
            {f.label}
          </Button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {listQuery.isPending ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        ) : error ? (
          <p className="p-6 text-sm text-destructive">{error}</p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No holding deposit agreements yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const daysLeft = daysUntilHoldEnd(row.holdEndDate);
              const expiringSoon =
                row.status === "ACTIVE" && daysLeft != null && daysLeft >= 0 && daysLeft <= 3;
              return (
                <li key={row.id}>
                  <Link
                    to={appHref(`holding-deposits/${row.id}`)}
                    className="group flex flex-wrap items-center gap-3 px-4 py-4 transition-colors hover:bg-accent/30 sm:px-5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground group-hover:text-primary">
                        {row.documentRef?.trim() || `Agreement #${row.id}`}
                      </p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {holdingDepositUnitTitle(row)}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {holdingDepositLocationSubtitle(row)}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        Hold until {formatHoldingDepositDate(row.holdEndDate)}
                        {row.status === "ACTIVE" && daysLeft != null ? (
                          <span
                            className={cn(
                              "ml-2 font-medium",
                              expiringSoon ? "text-amber-700 dark:text-amber-300" : "",
                            )}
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
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset",
                          holdingDepositStatusBadgeClass(row.status),
                        )}
                      >
                        {holdingDepositStatusLabel(row.status)}
                      </span>
                      <span className="tabular-nums text-sm font-semibold">
                        {formatBaht(row.depositAmount)}
                      </span>
                      <ChevronRight
                        className="size-4 text-muted-foreground opacity-60 group-hover:opacity-100"
                        aria-hidden
                      />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>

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

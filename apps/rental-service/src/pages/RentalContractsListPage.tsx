import {
  createRentalContractApis,
  useDeleteRentalContractMutation,
  useRentalContractsPageableQuery,
  type RentalContractDto,
} from "@repo/rental-contract";
import {
  RequirePermission,
  usePermissionAuthorization,
} from "@repo/admin-access";
import { usePagination } from "@repo/hooks";
import { Button, ConfirmAlertModal, EmptyState, Input, showToast, TableSkeletonRows } from "@repo/ui";
import { useQueries } from "@tanstack/react-query";
import { Loader2, Plus, RefreshCw, Trash2 } from "lucide-react";
import type { MouseEvent } from "react";
import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PageHeader } from "@rental-service/components/PageHeader";
import { cn } from "@rental-service/lib/cn";
import {
  rentalContractLifecycleBadgeClass,
  rentalContractLifecycleDotClass,
  rentalContractLifecycleLabel,
  rentalContractLifecycleStatus,
} from "@rental-service/lib/rental-contract-lifecycle";
import { getLilyUserById } from "@rental-service/shared/api/lily-users-api";
import type { LilyUserDto } from "@rental-service/shared/types/lily-user.types";
import {
  contractLinkedEntityDetailPath,
  rentalContractDetailPath,
  tenantCustomerDetailPath,
} from "@rental-service/shared/lib/admin-shell-paths";

/**
 * The pageable endpoint has no status filter (contracts have no backend
 * status field), so an active status filter fetches a large batch and
 * filters/paginates it client-side instead of trusting server paging.
 */
const STATUS_FILTER_FETCH_SIZE = 500;
type LifecycleFilter = "ALL" | "ACTIVE" | "EXPIRING_SOON";

const thbFormat = new Intl.NumberFormat("en-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 2,
});

const P = {
  list: "rental-service.rental-contract.list",
  read: "rental-service.rental-contract.read",
  create: "rental-service.rental-contract.create",
  delete: "rental-service.rental-contract.delete",
  tenantCustomerRead: "tenants.customer.read",
} as const;

function formatDate(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString();
}

function formatAgreedPriceThb(amount: number | null | undefined): string {
  if (amount == null) return "—";
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return "—";
  return thbFormat.format(n);
}

function displayUserFullName(u: LilyUserDto): string {
  const firstName = u.firstName?.trim() ?? "";
  const lastName = u.lastName?.trim() ?? "";
  const full = `${firstName} ${lastName}`.trim();
  if (full.length > 0) return full;
  if (u.email?.trim()) return u.email.trim();
  const un = u.username?.trim();
  if (un) return un;
  return `Customer #${u.id}`;
}

function swallowRowNav(e: MouseEvent<HTMLAnchorElement>): void {
  e.stopPropagation();
}

function swallowRowAction(e: MouseEvent<HTMLButtonElement>): void {
  e.stopPropagation();
}

export function RentalContractsListPage() {
  const navigate = useNavigate();
  const { hasPermission, isLoading: permsLoading } = usePermissionAuthorization();
  const canOpenDetail = !permsLoading && hasPermission(P.read);
  const canDelete = !permsLoading && hasPermission(P.delete);
  const canSeeTenantCustomers = !permsLoading && hasPermission(P.tenantCustomerRead);

  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 500,
  });

  const [customerUserIdFilter, setCustomerUserIdFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<LifecycleFilter>("ALL");
  const [pendingDeleteRow, setPendingDeleteRow] = useState<RentalContractDto | null>(null);

  const filter = useMemo(() => {
    const t = customerUserIdFilter.trim();
    if (!/^\d+$/.test(t)) return {};
    const id = Number(t);
    if (!Number.isFinite(id) || id < 1) return {};
    return { customerUserId: id };
  }, [customerUserIdFilter]);

  const isStatusFiltering = statusFilter !== "ALL";

  const pageRequest = useMemo(
    () => ({
      pageNumber: isStatusFiltering ? 1 : page,
      pageSize: isStatusFiltering ? STATUS_FILTER_FETCH_SIZE : pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter,
    }),
    [isStatusFiltering, page, pageSize, filter],
  );

  const apis = useMemo(() => createRentalContractApis(), []);
  const listQ = useRentalContractsPageableQuery(apis, pageRequest);
  const deleteMut = useDeleteRentalContractMutation(apis);

  const rows = listQ.data?.items ?? [];
  const meta = listQ.data?.meta;

  const statusFilteredRows = useMemo(() => {
    if (!isStatusFiltering) return rows;
    return rows.filter((r) => {
      const status = rentalContractLifecycleStatus(r);
      return statusFilter === "ACTIVE" ? status === "active" : status === "expiring_soon";
    });
  }, [rows, isStatusFiltering, statusFilter]);

  const totalPages = isStatusFiltering
    ? Math.max(1, Math.ceil(statusFilteredRows.length / pageSize))
    : Math.max(1, Number(meta?.totalPages ?? 1));
  const totalCount = isStatusFiltering
    ? statusFilteredRows.length
    : Number(meta?.totalElements ?? rows.length);
  const displayRows = isStatusFiltering
    ? statusFilteredRows.slice((page - 1) * pageSize, page * pageSize)
    : rows;
  const listReady = listQ.isSuccess && displayRows.length > 0;

  const customerIds = useMemo(() => {
    const s = new Set<number>();
    for (const r of displayRows) {
      if (typeof r.customerUserId === "number" && r.customerUserId > 0) {
        s.add(r.customerUserId);
      }
    }
    return [...s];
  }, [displayRows]);

  const userQueries = useQueries({
    queries: customerIds.map((id) => ({
      queryKey: ["rental-service", "lily-user", id] as const,
      queryFn: () => getLilyUserById(id),
      staleTime: 5 * 60_000,
      enabled: listReady,
    })),
  });

  const userNameById = useMemo(() => {
    const m = new Map<number, string>();
    for (let i = 0; i < customerIds.length; i++) {
      const id = customerIds[i]!;
      const row = userQueries[i]?.data;
      if (row) m.set(id, displayUserFullName(row));
    }
    return m;
  }, [customerIds, userQueries]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Rental contracts"
        description="Rental service contracts from Lily (POST /rental-contracts/pageable)."
        actions={
          <RequirePermission code={P.create}>
            <Button
              type="button"
              className="gap-2"
              onClick={() => navigate("/rental-service/new")}
            >
              <Plus className="size-4" />
              New rental contract
            </Button>
          </RequirePermission>
        }
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="relative max-w-xs flex-1">
          <label htmlFor="rs-customer-filter" className="mb-1 block text-sm text-muted-foreground">
            Filter by customer user id
          </label>
          <Input
            id="rs-customer-filter"
            value={customerUserIdFilter}
            onChange={(e) => {
              setCustomerUserIdFilter(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. 42"
            inputMode="numeric"
            className="font-mono"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="rs-status-filter" className="mb-1 block text-sm text-muted-foreground">
            Status
          </label>
          <select
            id="rs-status-filter"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as LifecycleFilter);
              setPage(1);
            }}
            className="h-9 w-full rounded-md border border-stone-200 bg-white px-3 text-sm sm:w-[160px]"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="EXPIRING_SOON">Expiring soon</option>
          </select>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1.5"
          disabled={listQ.isFetching}
          onClick={() => void listQ.refetch()}
        >
          <RefreshCw className={`size-3.5 ${listQ.isFetching ? "animate-spin" : ""}`} aria-hidden />
          Refresh
        </Button>
      </div>

      {listQ.isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">Could not load rental contracts.</p>
          <Button type="button" size="sm" variant="outline" className="mt-2" onClick={() => void listQ.refetch()}>
            Try again
          </Button>
        </div>
      ) : !listQ.isLoading && displayRows.length === 0 ? (
        <EmptyState
          title={
            isStatusFiltering
              ? "No matching contracts"
              : customerUserIdFilter.trim()
                ? "No matching contracts"
                : "No rental contracts yet"
          }
          description={
            isStatusFiltering
              ? "Try a different status filter."
              : customerUserIdFilter.trim()
                ? "Try clearing the customer user filter or use a different id."
                : "Create a rental contract or adjust org access if the list should show data."
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50/80">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">Customer</th>
                  <th className="px-3 py-2 font-medium">Entity</th>
                  <th className="px-3 py-2 font-medium">Period</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Billing</th>
                  <th className="px-3 py-2 font-medium text-right">Rent (THB)</th>
                  <th className="px-3 py-2 font-medium">Updated</th>
                  {canDelete ? <th className="w-14 px-3 py-2 font-medium text-right">Actions</th> : null}
                </tr>
              </thead>
              <tbody aria-busy={listQ.isLoading || undefined}>
                {listQ.isLoading ? (
                  <TableSkeletonRows
                    columnCount={canDelete ? 9 : 8}
                    rowCount={Math.min(Math.max(pageSize, 5), 10)}
                    tdClassName="px-3 py-2"
                  />
                ) : (
                displayRows.map((r: RentalContractDto) => {
                  const cid = typeof r.customerUserId === "number" ? r.customerUserId : 0;
                  const userLabel = cid > 0 ? userNameById.get(cid) : undefined;
                  const customerQueryIdx = cid > 0 ? customerIds.indexOf(cid) : -1;
                  const customerBusy =
                    customerQueryIdx >= 0 ? userQueries[customerQueryIdx]?.isLoading === true : false;
                  const entityPath = contractLinkedEntityDetailPath(r.entityType, r.entityId);

                  return (
                    <tr
                      key={r.id}
                      onClick={() => {
                        if (canOpenDetail) navigate(rentalContractDetailPath(r.id));
                      }}
                      className={cn(
                        "border-b border-stone-100 transition-colors last:border-0",
                        canOpenDetail
                          ? "cursor-pointer hover:bg-stone-100"
                          : "cursor-default",
                      )}
                    >
                      <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{r.id}</td>
                      <td className="max-w-[15rem] px-3 py-2 align-top">
                        {cid < 1 ? (
                          "—"
                        ) : customerBusy && !userLabel ? (
                          <Loader2 className="size-4 animate-spin" aria-hidden />
                        ) : canSeeTenantCustomers ? (
                          <Link
                            to={tenantCustomerDetailPath(cid)}
                            onClick={swallowRowNav}
                            className="block truncate font-medium underline-offset-2 hover:underline"
                          >
                            {userLabel ?? `Customer #${cid}`}
                          </Link>
                        ) : (
                          <span className="block truncate font-medium">
                            {userLabel ?? `Customer #${cid}`}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[12rem] px-3 py-2 align-top text-xs">
                        {r.entityType ? (
                          entityPath && canOpenDetail ? (
                            <Link
                              to={entityPath}
                              onClick={swallowRowNav}
                              className="text-primary hover:underline"
                            >
                              {r.entityType}
                              {r.entityId != null ? ` #${r.entityId}` : ""}
                            </Link>
                          ) : (
                            <>
                              {r.entityType}
                              {r.entityId != null ? ` #${r.entityId}` : ""}
                            </>
                          )
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
                        {formatDate(r.contractStartDate)} → {formatDate(r.contractEndDate)}
                      </td>
                      <td className="px-3 py-2">
                        {(() => {
                          const status = rentalContractLifecycleStatus(r);
                          return (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
                                rentalContractLifecycleBadgeClass(status),
                              )}
                            >
                              <span className={cn("size-1.5 rounded-full", rentalContractLifecycleDotClass(status))} />
                              {rentalContractLifecycleLabel(status)}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="px-3 py-2 text-xs">{r.billingCycle}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right text-xs tabular-nums">
                        {formatAgreedPriceThb(r.agreedPaymentAmountThb)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
                        {formatDate(r.updatedAt)}
                      </td>
                      {canDelete ? (
                        <td className="px-3 py-2 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Delete rental contract ${r.id}`}
                            onClick={(e) => {
                              swallowRowAction(e);
                              setPendingDeleteRow(r);
                            }}
                          >
                            <Trash2 className="size-4 text-destructive" />
                          </Button>
                        </td>
                      ) : null}
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
              {totalCount > 0 ? ` · ${totalCount} total` : null}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="h-9 rounded-md border border-stone-200 bg-white px-2 text-sm"
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
              >
                {[10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      <ConfirmAlertModal
        open={pendingDeleteRow != null}
        onOpenChange={(open) => {
          if (!open) setPendingDeleteRow(null);
        }}
        title={
          pendingDeleteRow != null
            ? `Delete rental contract #${pendingDeleteRow.id}?`
            : "Delete rental contract?"
        }
        description="The contract will be soft-deleted and removed from lists. Linked tax invoices are not deleted."
        destructive
        confirmLabel="Delete"
        pending={deleteMut.isPending}
        onConfirm={async () => {
          if (pendingDeleteRow == null) return;
          try {
            await deleteMut.mutateAsync(pendingDeleteRow.id);
            showToast.success({ title: "Rental contract deleted" });
          } catch (e) {
            showToast.error({
              title: "Delete failed",
              description: e instanceof Error ? e.message : "Unknown error",
            });
          } finally {
            setPendingDeleteRow(null);
          }
        }}
      />
    </div>
  );
}

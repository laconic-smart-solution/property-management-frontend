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
import { useDebounce, usePagination } from "@repo/hooks";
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
type LifecycleFilter = "ALL" | "ACTIVE" | "UPCOMING" | "EXPIRING_SOON" | "EXPIRED";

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
  const [customerNameFilter, setCustomerNameFilter] = useState("");
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>("ALL");
  const [entityIdFilter, setEntityIdFilter] = useState("");
  const [startDateFromFilter, setStartDateFromFilter] = useState("");
  const [startDateToFilter, setStartDateToFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<LifecycleFilter>("ALL");
  const [pendingDeleteRow, setPendingDeleteRow] = useState<RentalContractDto | null>(null);

  // Debounce text inputs for smooth reactive filtering as user types
  const debouncedCustomerUserId = useDebounce(customerUserIdFilter, 250);
  const debouncedCustomerName = useDebounce(customerNameFilter, 250);
  const debouncedEntityId = useDebounce(entityIdFilter, 250);

  const filter = useMemo(() => {
    const f: Record<string, any> = {};

    const cid = debouncedCustomerUserId.trim();
    if (/^\d+$/.test(cid)) {
      const id = Number(cid);
      if (Number.isFinite(id) && id > 0) f.customerUserId = id;
    }

    const cname = debouncedCustomerName.trim();
    if (cname) {
      f.customerName = cname;
    }

    if (entityTypeFilter !== "ALL") {
      f.entityType = entityTypeFilter;
    }

    const eid = debouncedEntityId.trim();
    if (/^\d+$/.test(eid)) {
      const id = Number(eid);
      if (Number.isFinite(id) && id > 0) f.entityId = id;
    }

    if (startDateFromFilter) {
      f.startDateFrom = startDateFromFilter;
    }
    if (startDateToFilter) {
      f.startDateTo = startDateToFilter;
    }

    if (statusFilter !== "ALL") {
      f.status = statusFilter;
    }

    return f;
  }, [
    debouncedCustomerUserId,
    debouncedCustomerName,
    entityTypeFilter,
    debouncedEntityId,
    startDateFromFilter,
    startDateToFilter,
    statusFilter,
  ]);

  const hasActiveFilters =
    Boolean(customerUserIdFilter.trim()) ||
    Boolean(customerNameFilter.trim()) ||
    entityTypeFilter !== "ALL" ||
    Boolean(entityIdFilter.trim()) ||
    Boolean(startDateFromFilter) ||
    Boolean(startDateToFilter) ||
    statusFilter !== "ALL";

  const clearAllFilters = () => {
    setCustomerUserIdFilter("");
    setCustomerNameFilter("");
    setEntityTypeFilter("ALL");
    setEntityIdFilter("");
    setStartDateFromFilter("");
    setStartDateToFilter("");
    setStatusFilter("ALL");
    setPage(1);
  };

  const pageRequest = useMemo(
    () => ({
      pageNumber: page,
      pageSize: pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter,
    }),
    [page, pageSize, filter],
  );

  const apis = useMemo(() => createRentalContractApis(), []);
  const listQ = useRentalContractsPageableQuery(apis, pageRequest);
  const deleteMut = useDeleteRentalContractMutation(apis);

  const displayRows = listQ.data?.items ?? [];
  const meta = listQ.data?.meta;

  const totalPages = Math.max(1, Number(meta?.totalPages ?? 1));
  const totalCount = Number(meta?.totalElements ?? displayRows.length);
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
    <div className="space-y-6">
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

      {/* Comprehensive Filter Toolbar */}
      <div className="rounded-xl border border-stone-200/80 bg-white p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Filter Contracts
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-medium text-amber-600 hover:text-amber-700 hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 items-end">
          {/* 1. Customer User ID */}
          <div>
            <label htmlFor="rs-customer-id-filter" className="mb-1 block text-xs font-medium text-stone-600">
              Customer ID
            </label>
            <Input
              id="rs-customer-id-filter"
              value={customerUserIdFilter}
              onChange={(e) => {
                setCustomerUserIdFilter(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. 64"
              inputMode="numeric"
              className="h-9 text-xs font-mono"
            />
          </div>

          {/* 2. Customer Name */}
          <div>
            <label htmlFor="rs-customer-name-filter" className="mb-1 block text-xs font-medium text-stone-600">
              Customer Name
            </label>
            <Input
              id="rs-customer-name-filter"
              value={customerNameFilter}
              onChange={(e) => {
                setCustomerNameFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Search name/email..."
              className="h-9 text-xs"
            />
          </div>

          {/* 3. Entity (Type & ID) */}
          <div className="flex gap-1.5">
            <div className="flex-1">
              <label htmlFor="rs-entity-type-filter" className="mb-1 block text-xs font-medium text-stone-600">
                Entity
              </label>
              <select
                id="rs-entity-type-filter"
                value={entityTypeFilter}
                onChange={(e) => {
                  setEntityTypeFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-md border border-stone-200 bg-white px-2 text-xs"
              >
                <option value="ALL">All Entities</option>
                <option value="UNIT">Unit</option>
                <option value="FLOOR">Floor</option>
                <option value="BUILDING">Building</option>
                <option value="PROJECT">Project</option>
              </select>
            </div>
            <div className="w-20">
              <label htmlFor="rs-entity-id-filter" className="mb-1 block text-xs font-medium text-stone-600">
                Entity ID
              </label>
              <Input
                id="rs-entity-id-filter"
                value={entityIdFilter}
                onChange={(e) => {
                  setEntityIdFilter(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. 40"
                inputMode="numeric"
                className="h-9 text-xs font-mono px-2"
              />
            </div>
          </div>

          {/* 4. Date Range */}
          <div>
            <label htmlFor="rs-start-date-from" className="mb-1 block text-xs font-medium text-stone-600">
              Start Date From
            </label>
            <input
              type="date"
              id="rs-start-date-from"
              value={startDateFromFilter}
              onChange={(e) => {
                setStartDateFromFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-md border border-stone-200 bg-white px-2.5 text-xs"
            />
          </div>

          <div>
            <label htmlFor="rs-start-date-to" className="mb-1 block text-xs font-medium text-stone-600">
              Start Date To
            </label>
            <input
              type="date"
              id="rs-start-date-to"
              value={startDateToFilter}
              onChange={(e) => {
                setStartDateToFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-md border border-stone-200 bg-white px-2.5 text-xs"
            />
          </div>

          {/* 5. Status & Refresh */}
          <div className="flex gap-2 items-center">
            <div className="flex-1">
              <label htmlFor="rs-status-filter" className="mb-1 block text-xs font-medium text-stone-600">
                Status
              </label>
              <select
                id="rs-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value as LifecycleFilter);
                  setPage(1);
                }}
                className="h-9 w-full rounded-md border border-stone-200 bg-white px-2 text-xs font-medium"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="EXPIRING_SOON">Expiring soon</option>
                <option value="EXPIRED">Expired</option>
                <option value="UPCOMING">Upcoming</option>
              </select>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 gap-1 px-2.5 mt-5"
              disabled={listQ.isFetching}
              onClick={() => void listQ.refetch()}
              title="Refresh list"
            >
              <RefreshCw className={`size-3.5 ${listQ.isFetching ? "animate-spin" : ""}`} aria-hidden />
            </Button>
          </div>
        </div>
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
            hasActiveFilters
              ? "No matching rental contracts"
              : "No rental contracts yet"
          }
          description={
            hasActiveFilters
              ? "Try adjusting or clearing your filter criteria to see more results."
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

import {
  createContractApis,
  useDeleteServiceContractMutation,
  useServiceContractsPageableQuery,
  type ServiceContractDto,
  type ServiceContractFilter,
} from "@repo/contract";
import { RequirePermission, usePermissionAuthorization } from "@repo/admin-access";
import { useDebounce, usePagination } from "@repo/hooks";
import { Button, ConfirmAlertModal, EmptyState, Input, showToast, TableSkeletonRows } from "@repo/ui";
import { useQueries } from "@tanstack/react-query";
import { Loader2, Plus, RefreshCw, Search, Trash2, X } from "lucide-react";
import type { MouseEvent } from "react";
import { Suspense, lazy, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "@contract-agreement/components/PageHeader";
import { cn } from "@contract-agreement/lib/cn";
import { getLilyUserById } from "@contract-agreement/shared/api/lily-users-api";
import { getSvoServiceOfferById } from "@contract-agreement/shared/api/svo-service-offer-get-api";
import type { LilyUserDto } from "@contract-agreement/shared/types/lily-user.types";
import {
  contractLinkedEntityDetailPath,
  serviceOfferDetailPath,
  tenantCustomerDetailPath,
} from "@contract-agreement/shared/lib/admin-shell-paths";

const ContractDetailDialog = lazy(async () => {
  const m = await import(
    "@contract-agreement/features/contracts/ContractDetailDialog"
  );
  return { default: m.ContractDetailDialog };
});

const ContractCreateDialog = lazy(async () => {
  const m = await import(
    "@contract-agreement/features/contracts/ContractCreateDialog"
  );
  return { default: m.ContractCreateDialog };
});

const ContractEditDialog = lazy(async () => {
  const m = await import(
    "@contract-agreement/features/contracts/ContractEditDialog"
  );
  return { default: m.ContractEditDialog };
});

const thbFormat = new Intl.NumberFormat("en-TH", {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 2,
});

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

function serviceIdsForRow(r: ServiceContractDto): number[] {
  const fromMulti = Array.isArray(r.serviceIds) ? r.serviceIds.filter((id) => id > 0) : [];
  if (fromMulti.length > 0) return fromMulti;
  if (r.serviceId != null && r.serviceId > 0) return [r.serviceId];
  return [];
}

function swallowRowNav(e: MouseEvent<HTMLAnchorElement>): void {
  e.stopPropagation();
}

function swallowRowAction(e: MouseEvent<HTMLButtonElement>): void {
  e.stopPropagation();
}

/** Lily permission codes (`seed/permissions.json`) for service contracts & holding deposits. */
const P = {
  contractList: "contract-agreement.service-contract.list",
  contractRead: "contract-agreement.service-contract.read",
  contractCreate: "contract-agreement.service-contract.create",
  contractDuplicate: "contract-agreement.service-contract.duplicate",
  contractDelete: "contract-agreement.service-contract.delete",
  tenantCustomerRead: "tenants.customer.read",
  serviceOfferRead: "service-offer.service-offer.read",
} as const;

export function ContractsListPage() {
  const { hasPermission, hasSomePermission, isLoading: permsLoading } =
    usePermissionAuthorization();

  const canOpenContractDetail = permsLoading
    ? false
    : hasSomePermission([P.contractRead, P.contractDuplicate]);
  const canDeleteContract = !permsLoading && hasPermission(P.contractDelete);
  const canSeeTenantCustomers = !permsLoading && hasPermission(P.tenantCustomerRead);
  const canSeeServiceCatalog = !permsLoading && hasPermission(P.serviceOfferRead);
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
    maxPageSize: 500,
  });

  const [viewingId, setViewingId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [customerNameFilter, setCustomerNameFilter] = useState("");
  const [dateFromFilter, setDateFromFilter] = useState("");
  const [dateToFilter, setDateToFilter] = useState("");
  const [pendingDeleteRow, setPendingDeleteRow] = useState<ServiceContractDto | null>(null);

  const debouncedCustomerName = useDebounce(customerNameFilter, 300);

  const filter = useMemo(() => {
    const f: ServiceContractFilter = {};
    const name = debouncedCustomerName.trim();
    if (name) {
      f.customerName = name;
    }
    if (dateFromFilter) {
      f.dateFrom = dateFromFilter;
      f.startDateFrom = dateFromFilter;
    }
    if (dateToFilter) {
      f.dateTo = dateToFilter;
      f.startDateTo = dateToFilter;
    }
    return f;
  }, [debouncedCustomerName, dateFromFilter, dateToFilter]);

  const hasActiveFilters = Boolean(
    customerNameFilter.trim() || dateFromFilter || dateToFilter,
  );

  const clearAllFilters = () => {
    setCustomerNameFilter("");
    setDateFromFilter("");
    setDateToFilter("");
    setPage(1);
  };

  const pageRequest = useMemo(
    () => ({
      pageNumber: page,
      pageSize,
      sortBy: "updatedAt",
      sortOrder: "DESC" as const,
      filter,
    }),
    [page, pageSize, filter],
  );

  const apis = useMemo(() => createContractApis(), []);
  const listQ = useServiceContractsPageableQuery(apis, pageRequest);
  const deleteMut = useDeleteServiceContractMutation(apis);

  const rows = listQ.data?.items ?? [];
  const meta = listQ.data?.meta;
  const totalPages = Math.max(1, Number(meta?.totalPages ?? 1));
  const totalCount = Number(meta?.totalElements ?? rows.length);

  const listReady = listQ.isSuccess && rows.length > 0;

  const customerIds = useMemo(() => {
    const s = new Set<number>();
    for (const r of rows) {
      if (typeof r.customerUserId === "number" && r.customerUserId > 0) {
        s.add(r.customerUserId);
      }
    }
    return [...s];
  }, [rows]);

  const offerIds = useMemo(() => {
    const s = new Set<number>();
    for (const r of rows) {
      for (const id of serviceIdsForRow(r)) {
        s.add(id);
      }
    }
    return [...s];
  }, [rows]);

  const userQueries = useQueries({
    queries: customerIds.map((id) => ({
      queryKey: ["contract-agreement", "lily-user", id] as const,
      queryFn: () => getLilyUserById(id),
      staleTime: 5 * 60_000,
      enabled: listReady,
    })),
  });

  const offerQueries = useQueries({
    queries: offerIds.map((id) => ({
      queryKey: ["contract-agreement", "svo-offer-summary", id] as const,
      queryFn: () => getSvoServiceOfferById(id),
      staleTime: 5 * 60_000,
      enabled: listReady && offerIds.length > 0,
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

  const offerLabelById = useMemo(() => {
    const m = new Map<number, string>();
    for (let i = 0; i < offerIds.length; i++) {
      const id = offerIds[i]!;
      const row = offerQueries[i]?.data;
      if (row) {
        const name = row.serviceName?.trim();
        const code = row.serviceCode?.trim();
        m.set(
          id,
          name?.length
            ? code
              ? `${name} (${code})`
              : name
            : `Service #${id}`,
        );
      }
    }
    return m;
  }, [offerIds, offerQueries]);

  const displayedRows = useMemo(() => {
    if (!debouncedCustomerName.trim() && !dateFromFilter && !dateToFilter) {
      return rows;
    }
    return rows.filter((r) => {
      if (debouncedCustomerName.trim()) {
        const term = debouncedCustomerName.trim().toLowerCase();
        const cid = typeof r.customerUserId === "number" ? r.customerUserId : 0;
        const name = (userNameById.get(cid) ?? "").toLowerCase();
        if (name && !name.includes(term) && !String(cid).includes(term)) {
          return false;
        }
      }
      if (dateFromFilter) {
        if (r.contractEndDate && r.contractEndDate < dateFromFilter) {
          return false;
        }
      }
      if (dateToFilter) {
        if (r.contractStartDate && r.contractStartDate > dateToFilter) {
          return false;
        }
      }
      return true;
    });
  }, [rows, debouncedCustomerName, dateFromFilter, dateToFilter, userNameById]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Contracts & agreements"
        description="Service contracts from Lily (POST /service-contracts/pageable)."
        actions={
          <RequirePermission code={P.contractCreate}>
            <Button
              type="button"
              className="gap-2"
              onClick={() => setCreating(true)}
            >
              <Plus className="size-4" />
              New Contract
            </Button>
          </RequirePermission>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-stone-200/80 bg-white p-4 shadow-sm sm:flex-row sm:flex-wrap sm:items-end">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="ca-customer-name-filter" className="mb-1 block text-xs font-medium text-stone-600">
            Customer Name
          </label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="ca-customer-name-filter"
              value={customerNameFilter}
              onChange={(e) => {
                setCustomerNameFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Search by customer name..."
              className="h-9 pl-8 text-sm"
              aria-label="Filter by customer name"
            />
          </div>
        </div>

        <div className="w-full sm:w-44">
          <label htmlFor="ca-date-from" className="mb-1 block text-xs font-medium text-stone-600">
            Period From
          </label>
          <input
            type="date"
            id="ca-date-from"
            value={dateFromFilter}
            onChange={(e) => {
              setDateFromFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-md border border-stone-200 bg-white px-2.5 text-sm text-stone-900 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="Filter by start date from"
          />
        </div>

        <div className="w-full sm:w-44">
          <label htmlFor="ca-date-to" className="mb-1 block text-xs font-medium text-stone-600">
            Period To
          </label>
          <input
            type="date"
            id="ca-date-to"
            value={dateToFilter}
            onChange={(e) => {
              setDateToFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-md border border-stone-200 bg-white px-2.5 text-sm text-stone-900 shadow-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            aria-label="Filter by end date to"
          />
        </div>

        <div className="flex items-center gap-2">
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearAllFilters}
              className="h-9 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="mr-1 size-3.5" />
              Reset
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 gap-1.5 text-xs"
            disabled={listQ.isFetching}
            onClick={() => void listQ.refetch()}
            aria-label="Reload contracts"
          >
            <RefreshCw className={`size-3.5 ${listQ.isFetching ? "animate-spin" : ""}`} aria-hidden />
            Refresh
          </Button>
        </div>
      </div>

      {listQ.isError ? (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm">
          <p className="font-medium text-destructive">Could not load contracts.</p>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-2"
            onClick={() => void listQ.refetch()}
          >
            Try again
          </Button>
        </div>
      ) : !listQ.isLoading && displayedRows.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? "No matching contracts" : "No contracts yet"}
          description={
            hasActiveFilters
              ? "Try adjusting your customer name or date range filters."
              : "Create a contract or adjust org access if the list should show data."
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-lg border border-stone-200 bg-white shadow-sm">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-stone-200 bg-stone-50/80">
                <tr>
                  <th className="px-3 py-2 font-medium">ID</th>
                  <th className="px-3 py-2 font-medium">Customer</th>
                  <th className="px-3 py-2 font-medium">Services</th>
                  <th className="px-3 py-2 font-medium">Entity</th>
                  <th className="px-3 py-2 font-medium">Period</th>
                  <th className="px-3 py-2 font-medium">Billing</th>
                  <th className="px-3 py-2 font-medium text-right">Price</th>
                  <th className="px-3 py-2 font-medium">Updated</th>
                  {canDeleteContract ? (
                    <th className="w-14 px-3 py-2 font-medium text-right">Actions</th>
                  ) : null}
                </tr>
              </thead>
              <tbody aria-busy={listQ.isLoading || undefined}>
                {listQ.isLoading ? (
                  <TableSkeletonRows
                    columnCount={canDeleteContract ? 9 : 8}
                    rowCount={Math.min(Math.max(pageSize, 5), 10)}
                    tdClassName="px-3 py-2"
                  />
                ) : (
                displayedRows.map((r: ServiceContractDto) => {
                  const cid = typeof r.customerUserId === "number" ? r.customerUserId : 0;
                  const serviceIdsUi = serviceIdsForRow(r);

                  const userLabel =
                    cid > 0 ? (userNameById.get(cid) ?? undefined) : undefined;
                  const customerQueryIdx = cid > 0 ? customerIds.indexOf(cid) : -1;
                  const customerBusy =
                    customerQueryIdx >= 0 ? userQueries[customerQueryIdx]?.isLoading === true : false;

                  const allServiceLabels =
                    serviceIdsUi.length > 0
                      ? serviceIdsUi
                          .map((sid) =>
                            sid > 0 ? (offerLabelById.get(sid) ?? `#${sid}`) : `${sid}`,
                          )
                          .join(" · ")
                      : "";

                  const entityPath = contractLinkedEntityDetailPath(r.entityType, r.entityId);

                  return (
                    <tr
                      key={r.id}
                      onClick={() => {
                        if (canOpenContractDetail) {
                          setViewingId(r.id);
                        }
                      }}
                      aria-label={`Open service contract ${r.id}`}
                      className={cn(
                        "border-b border-stone-100 transition-colors last:border-0",
                        canOpenContractDetail
                          ? "cursor-pointer hover:bg-stone-100 dark:hover:bg-stone-800/50"
                          : "cursor-default",
                      )}
                    >
                      <td className="px-3 py-2 font-mono text-xs text-muted-foreground">{r.id}</td>
                      <td className="max-w-[15rem] px-3 py-2 align-top">
                        {cid < 1 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : customerBusy && !userLabel ? (
                          <span className="text-muted-foreground inline-flex items-center gap-2">
                            <Loader2 className="size-4 animate-spin" aria-hidden />
                            …
                          </span>
                        ) : canSeeTenantCustomers ? (
                          <Link
                            to={tenantCustomerDetailPath(cid)}
                            onClick={(e) => swallowRowNav(e)}
                            className="text-foreground hover:text-primary block max-w-full truncate font-medium underline-offset-2 hover:underline"
                            title={userLabel ? `${userLabel} (id ${cid})` : `Customer #${cid}`}
                          >

                            {userLabel ?? `Customer #${cid}`}
                          </Link>
                        ) : (
                          <span
                            className="block max-w-full truncate font-medium text-foreground"
                            title={userLabel ? `${userLabel} (id ${cid})` : `Customer #${cid}`}
                          >
                            {userLabel ?? `Customer #${cid}`}
                          </span>
                        )}
                      </td>
                      <td className="max-w-[min(420px,calc(100vw-420px))] px-3 py-2 align-top">
                        {serviceIdsUi.length === 0 ? (
                          <span className="text-muted-foreground">—</span>
                        ) : (
                          <div className="min-w-0 max-w-xl">
                            <div
                              className="flex flex-wrap items-baseline gap-x-2 gap-y-1"
                              title={allServiceLabels || undefined}
                            >
                              {serviceIdsUi.map((sid, idx) => {
                                const offerIdx = sid > 0 ? offerIds.indexOf(sid) : -1;
                                const loading =
                                  offerIdx >= 0 &&
                                  offerQueries[offerIdx]?.isLoading === true &&
                                  !offerLabelById.has(sid);
                                const label =
                                  sid > 0 ? (offerLabelById.get(sid) ?? `Service #${sid}`) : "—";

                                return (
                                  <span key={`${r.id}-${sid}-${idx}`} className="inline-flex max-w-full">
                                    {idx > 0 ? (
                                      <span
                                        className="text-muted-foreground mx-0.5 select-none"
                                        aria-hidden
                                      >
                                        ·
                                      </span>
                                    ) : null}
                                    {sid < 1 ? (
                                      <span className="text-muted-foreground">—</span>
                                    ) : loading ? (
                                      <span className="text-muted-foreground inline-flex items-center gap-1 pr-2">
                                        <Loader2 className="size-3 animate-spin shrink-0" aria-hidden />
                                        <span className="truncate font-mono text-xs">#{sid}</span>
                                      </span>
                                    ) : canSeeServiceCatalog ? (
                                      <Link
                                        to={serviceOfferDetailPath(sid)}
                                        title={offerLabelById.get(sid) ?? `Service #${sid}`}
                                        onClick={(e) => swallowRowNav(e)}
                                        className="text-primary hover:text-primary/90 hover:underline truncate max-w-[14rem]"
                                      >
                                        {label}
                                      </Link>
                                    ) : (
                                      <span className="truncate max-w-[14rem] text-foreground">
                                        {label}
                                      </span>
                                    )}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </td>
                      <td className="max-w-[12rem] whitespace-normal px-3 py-2 align-top text-xs">
                        {r.entityType ? (
                          entityPath && canOpenContractDetail ? (
                            <Link
                              to={entityPath}
                              onClick={(e) => swallowRowNav(e)}
                              className="text-primary hover:text-primary/90 underline-offset-2 hover:underline"
                              title={`Open ${String(r.entityType).trim()} detail`}
                            >
                              <span className="font-medium">{r.entityType}</span>
                              {r.entityId != null ? (
                                <span className="text-muted-foreground"> #{r.entityId}</span>
                              ) : null}
                            </Link>
                          ) : entityPath && !canOpenContractDetail ? (
                            <span
                              title="No permission to open linked property records."
                              className="text-muted-foreground"
                            >
                              <span className="font-medium">{r.entityType}</span>
                              {r.entityId != null ? (
                                <span className="text-muted-foreground"> #{r.entityId}</span>
                              ) : null}
                            </span>
                          ) : (
                            <span>
                              {r.entityType}
                              {r.entityId != null ? (
                                <span className="text-muted-foreground"> #{r.entityId}</span>
                              ) : null}
                            </span>
                          )
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 align-top text-xs text-muted-foreground">
                        {formatDate(r.contractStartDate)} → {formatDate(r.contractEndDate)}
                      </td>
                      <td className="px-3 py-2 align-top text-xs">{r.billingCycle}</td>
                      <td
                        className="whitespace-nowrap px-3 py-2 align-top text-right text-xs tabular-nums"
                        title="Agreed payment amount (THB)"
                      >
                        {formatAgreedPriceThb(r.agreedPaymentAmountThb)}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 align-top text-xs text-muted-foreground">
                        {formatDate(r.updatedAt)}
                      </td>
                      {canDeleteContract ? (
                        <td className="px-3 py-2 text-right">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label={`Delete service contract ${r.id}`}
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
              <label htmlFor="ca-page-size" className="text-sm text-muted-foreground">
                Rows
              </label>
              <select
                id="ca-page-size"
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1 || listQ.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page >= totalPages || listQ.isFetching}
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
            ? `Delete service contract #${pendingDeleteRow.id}?`
            : "Delete service contract?"
        }
        description="The contract will be soft-deleted and removed from lists. Linked tax invoices are not deleted."
        destructive
        confirmLabel="Delete"
        pending={deleteMut.isPending}
        onConfirm={async () => {
          if (pendingDeleteRow == null) return;
          try {
            await deleteMut.mutateAsync(pendingDeleteRow.id);
            showToast.success({ title: "Service contract deleted" });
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

      {creating ? (
        <Suspense fallback={null}>
          <ContractCreateDialog
            open
            onOpenChange={(open) => {
              if (!open) setCreating(false);
            }}
            onCreated={(id) => {
              void listQ.refetch();
              if (id != null && Number.isFinite(id) && id > 0) {
                setViewingId(id);
              }
            }}
          />
        </Suspense>
      ) : null}

      {editingId != null ? (
        <Suspense fallback={null}>
          <ContractEditDialog
            open
            contractId={editingId}
            onOpenChange={(open) => {
              if (!open) setEditingId(null);
            }}
            onSaved={(id) => {
              void listQ.refetch();
              setViewingId(id);
            }}
          />
        </Suspense>
      ) : null}

      {viewingId != null ? (
        <Suspense fallback={null}>
          <ContractDetailDialog
            open
            contractId={viewingId}
            onOpenChange={(open) => {
              if (!open) setViewingId(null);
            }}
            onDeleted={() => {
              setViewingId(null);
              void listQ.refetch();
            }}
            onEdit={(id) => {
              setViewingId(null);
              setEditingId(id);
            }}
            onDuplicated={(id) => {
              void listQ.refetch();
              setViewingId(id);
            }}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

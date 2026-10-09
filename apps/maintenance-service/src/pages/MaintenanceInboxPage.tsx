import { LayoutGrid, LayoutList } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { usePagination } from "@repo/hooks";
import { Button, cn, ErrorState, Skeleton, TableSkeletonRows } from "@repo/ui";
import { usePermissionAuthorization } from "@repo/admin-access";
import { maintenanceTicketsQueryKeys } from "../context/MaintenanceTicketsContext";
import type { MaintenanceTicket, MaintenanceTicketStatus } from "../shared/maintenance.types";
import { maintenanceTicketService } from "../shared/services/maintenance-ticket.service";
import { MAINT_PERM, PRTY_PERM_VIEW_HIERARCHY } from "../lib/maint-permission-codes";
import { maintenanceStatusBadgeClass, maintenanceStatusLabel } from "../lib/maintenance-display";
import { MaintenanceTablePagination } from "../components/MaintenanceTablePagination";

type InboxStatusFilter = "ALL" | MaintenanceTicketStatus;

function formatShort(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function entityDisplay(t: MaintenanceTicket): string {
  const label = (t.entityLabel ?? "").trim();
  if (label) return label;
  return `${t.entityType} #${t.entityId}`;
}

function parsePositiveEntityId(t: MaintenanceTicket): number | null {
  const n = Number(t.entityId);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function propertyLocationHref(
  t: MaintenanceTicket,
  canPropertyUnit: boolean,
  canHierarchy: boolean,
): string | null {
  const id = parsePositiveEntityId(t);
  if (id == null) return null;
  switch (t.entityType) {
    case "UNIT":
      return canPropertyUnit ? `/properties/units/${id}` : null;
    case "FLOOR":
      return canHierarchy ? `/properties/floors/${id}` : null;
    case "BUILDING":
      return canHierarchy ? `/properties/buildings/${id}` : null;
    case "PROJECT":
      return canHierarchy ? `/properties/${id}` : null;
    default:
      return null;
  }
}

function LocationCell({ t, href }: { t: MaintenanceTicket; href: string | null }) {
  const text = entityDisplay(t);
  if (href == null) {
    return <span className="text-muted-foreground">{text}</span>;
  }
  return (
    <Link
      to={href}
      className="font-medium text-primary underline-offset-4 hover:underline"
      onClick={(e) => {
        e.stopPropagation();
      }}
    >
      {text}
    </Link>
  );
}

function InboxTicketCardBody({ t }: { t: MaintenanceTicket }) {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</p>
          <p className="font-semibold">{t.title}</p>
          <p className="text-sm text-muted-foreground">{entityDisplay(t)}</p>
          {t.createdByFullName ? (
            <p className="text-xs text-muted-foreground">Created by {t.createdByFullName}</p>
          ) : null}
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${maintenanceStatusBadgeClass(t.status)}`}
        >
          {maintenanceStatusLabel(t.status)}
        </span>
      </div>
      <p className="mt-2 text-xs text-muted-foreground">Submitted {formatShort(t.submittedAt)}</p>
    </>
  );
}

export function MaintenanceInboxPage() {
  const navigate = useNavigate();
  const { hasEveryPermission, hasPermission, isLoading: permLoading } =
    usePermissionAuthorization();
  const { page, pageSize, setPage, setPageSize } = usePagination({
    pageParam: "mPage",
    pageSizeParam: "mPageSize",
    defaultPageSize: 10,
  });
  const [viewMode, setViewMode] = useState<"table" | "list">("table");
  const [statusFilter, setStatusFilter] = useState<InboxStatusFilter>("ALL");

  const canListInbox =
    !permLoading &&
    hasEveryPermission([MAINT_PERM.viewInbox, MAINT_PERM.ticketList]);

  const summaryQuery = useQuery({
    queryKey: maintenanceTicketsQueryKeys.summary(),
    queryFn: () => maintenanceTicketService.postMaintenanceTicketsSummary({}),
    enabled: canListInbox,
  });

  const ticketsQuery = useQuery({
    queryKey: maintenanceTicketsQueryKeys.inbox(page, pageSize, statusFilter),
    queryFn: () =>
      maintenanceTicketService.postMaintenanceTicketsPageable({
        pageNumber: page,
        pageSize,
        sortBy: "updatedAt",
        sortOrder: "DESC",
        filter: statusFilter === "ALL" ? {} : { status: statusFilter },
      }),
    enabled: canListInbox,
    placeholderData: keepPreviousData,
  });

  useEffect(() => {
    setPage(1);
  }, [statusFilter, setPage]);

  const summary = summaryQuery.data;
  const statusCounts = useMemo(
    () => ({
      total: summary?.total ?? 0,
      pending: summary?.pending ?? 0,
      awaitingCustomerConfirmation: summary?.awaitingCustomerConfirmation ?? 0,
      customerConfirmed: summary?.customerConfirmed ?? 0,
      approved: summary?.approved ?? 0,
      inProgress: summary?.inProgress ?? 0,
      resolved: summary?.resolved ?? 0,
    }),
    [summary],
  );

  const rows = ticketsQuery.data?.data ?? [];
  const totalCount = ticketsQuery.data?.meta?.totalElements ?? 0;

  const requestCountLabel = useMemo(() => {
    if (totalCount === 0 && !ticketsQuery.isFetching) {
      return statusFilter === "ALL" ? "0 requests" : "0 matching requests";
    }
    const grand = summary?.total ?? totalCount;
    if (statusFilter === "ALL") {
      return `${totalCount} request${totalCount === 1 ? "" : "s"}`;
    }
    return `${totalCount} matching · ${grand} total in inbox`;
  }, [statusFilter, summary?.total, totalCount, ticketsQuery.isFetching]);

  const canCreateRequest =
    !permLoading &&
    hasEveryPermission([
      MAINT_PERM.viewInbox,
      MAINT_PERM.ticketList,
      MAINT_PERM.ticketCreate,
    ]);
  const canOpenTicketDetail =
    !permLoading &&
    hasEveryPermission([MAINT_PERM.viewTicketDetail, MAINT_PERM.ticketRead]);
  const canLinkPropertyUnit =
    !permLoading && hasPermission(MAINT_PERM.propertyUnitRead);
  const canOpenPropertyHierarchy =
    !permLoading && hasPermission(PRTY_PERM_VIEW_HIERARCHY);

  const navigateToTicketDetail = (t: MaintenanceTicket) => {
    if (canOpenTicketDetail) {
      navigate(`/maintenance/tickets/${t.id}`);
    }
  };

  if (permLoading) {
    return <p className="text-sm text-muted-foreground">Checking access…</p>;
  }

  if (!canListInbox) {
    return (
      <div className="rounded-lg border border-border bg-muted/30 px-4 py-10 text-center text-sm text-muted-foreground">
        <p className="font-medium text-foreground">Cannot view maintenance inbox</p>
        <p className="mt-2 text-xs">
          You need inbox and list permissions for Maintenance &amp; Service.
        </p>
      </div>
    );
  }

  const listLoading = ticketsQuery.isPending && !ticketsQuery.data;
  const summaryLoading = summaryQuery.isPending && !summaryQuery.data;

  return (
    <div className="space-y-4">
      {ticketsQuery.isError ? (
        <ErrorState
          variant="muted"
          title="Could not load requests"
          description={
            ticketsQuery.error instanceof Error ? ticketsQuery.error.message : "Request failed."
          }
        >
          <Button type="button" variant="outline" size="sm" onClick={() => void ticketsQuery.refetch()}>
            Retry
          </Button>
        </ErrorState>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border bg-card px-4 py-3 text-left transition-all",
            "border-border",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "ALL" && "ring-2 ring-primary ring-offset-1",
          )}
          onClick={() => setStatusFilter("ALL")}
        >
          <p className="text-xs font-medium text-muted-foreground">Total requests</p>
          {summaryLoading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-foreground">{statusCounts.total}</p>
          )}
        </button>
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border border-amber-200 bg-amber-50/50 px-4 py-3 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "PENDING" && "ring-2 ring-primary ring-offset-1",
          )}
          onClick={() => setStatusFilter("PENDING")}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full bg-amber-500" />
            <p className="text-xs font-medium text-amber-900">Pending</p>
          </div>
          {summaryLoading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-amber-950">{statusCounts.pending}</p>
          )}
        </button>
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border border-violet-200 bg-violet-50/50 px-4 py-3 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "APPROVED" && "ring-2 ring-primary ring-offset-1",
          )}
          onClick={() => setStatusFilter("APPROVED")}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full bg-violet-500" />
            <p className="text-xs font-medium text-violet-900">Approved</p>
          </div>
          {summaryLoading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-violet-950">{statusCounts.approved}</p>
          )}
        </button>
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border border-sky-200 bg-sky-50/50 px-4 py-3 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "INPROGRESS" && "ring-2 ring-primary ring-offset-1",
          )}
          onClick={() => setStatusFilter("INPROGRESS")}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full bg-sky-500" />
            <p className="text-xs font-medium text-sky-900">Doing</p>
          </div>
          {summaryLoading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-sky-950">{statusCounts.inProgress}</p>
          )}
        </button>
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border border-emerald-200 bg-emerald-50/50 px-4 py-3 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "RESOLVED" && "ring-2 ring-primary ring-offset-1",
          )}
          onClick={() => setStatusFilter("RESOLVED")}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
            <p className="text-xs font-medium text-emerald-900">Resolved</p>
          </div>
          {summaryLoading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-2xl font-semibold text-emerald-950">{statusCounts.resolved}</p>
          )}
        </button>
      </div>

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/30 px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center">
        <p className="text-sm text-muted-foreground sm:min-w-0 sm:flex-1">{requestCountLabel}</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as InboxStatusFilter)}
            className="h-9 w-full min-w-[160px] rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-[180px]"
            aria-label="Filter by status"
          >
            <option value="ALL">All statuses</option>
            <option value="PENDING">Pending</option>
            <option value="AWAITING_CUSTOMER_CONFIRMATION">Awaiting customer</option>
            <option value="CUSTOMER_CONFIRMED">Customer confirmed</option>
            <option value="APPROVED">Approved</option>
            <option value="INPROGRESS">Doing</option>
            <option value="RESOLVED">Resolved</option>
          </select>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:justify-start">
            <div
              className="inline-flex rounded-lg border border-border bg-muted/40 p-1"
              role="group"
              aria-label="Inbox layout"
            >
              <Button
                type="button"
                variant={viewMode === "table" ? "default" : "ghost"}
                size="icon"
                className="size-8 shrink-0"
                aria-pressed={viewMode === "table"}
                title="Table view"
                onClick={() => setViewMode("table")}
              >
                <LayoutList className="size-4" aria-hidden />
                <span className="sr-only">Table view</span>
              </Button>
              <Button
                type="button"
                variant={viewMode === "list" ? "default" : "ghost"}
                size="icon"
                className="size-8 shrink-0"
                aria-pressed={viewMode === "list"}
                title="Card view"
                onClick={() => setViewMode("list")}
              >
                <LayoutGrid className="size-4" aria-hidden />
                <span className="sr-only">Card view</span>
              </Button>
            </div>
            {canCreateRequest ? (
              <Button asChild>
                <Link to="/maintenance/new">New request</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      {listLoading && viewMode === "table" ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-3 py-2 font-medium">Title</th>
                  <th className="px-3 py-2 font-medium">Unit / location</th>
                  <th className="px-3 py-2 font-medium">Created by</th>
                  <th className="px-3 py-2 font-medium">Submitted</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody aria-busy>
                <TableSkeletonRows
                  columnCount={5}
                  rowCount={Math.min(Math.max(pageSize, 5), 10)}
                  tdClassName="px-3 py-2"
                />
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {listLoading && viewMode !== "table" ? (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-48 w-full rounded-lg" />
        </div>
      ) : null}

      {!listLoading && viewMode === "table" && rows.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-border bg-muted/40">
                <tr>
                  <th className="px-3 py-2 font-medium">Title</th>
                  <th className="px-3 py-2 font-medium">Unit / location</th>
                  <th className="px-3 py-2 font-medium">Created by</th>
                  <th className="px-3 py-2 font-medium">Submitted</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => {
                  const locationHref = propertyLocationHref(
                    t,
                    canLinkPropertyUnit,
                    canOpenPropertyHierarchy,
                  );
                  return (
                    <tr
                      key={t.id}
                      tabIndex={canOpenTicketDetail ? 0 : undefined}
                      aria-label={
                        canOpenTicketDetail
                          ? `Open maintenance request ${t.ticketNumber}`
                          : undefined
                      }
                      className={
                        canOpenTicketDetail
                          ? "cursor-pointer border-b border-border/80 transition-colors hover:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                          : "border-b border-border/80"
                      }
                      onClick={
                        canOpenTicketDetail
                          ? (e) => {
                              if (!(e.target instanceof HTMLElement)) return;
                              if (
                                e.target.closest(
                                  "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                                )
                              ) {
                                return;
                              }
                              navigateToTicketDetail(t);
                            }
                          : undefined
                      }
                      onKeyDown={
                        canOpenTicketDetail
                          ? (e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                navigateToTicketDetail(t);
                              }
                            }
                          : undefined
                      }
                    >
                      <td className="px-3 py-2">
                        <div className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</div>
                        <div className="font-medium text-foreground">{t.title}</div>
                      </td>
                      <td className="px-3 py-2">
                        <LocationCell t={t} href={locationHref} />
                      </td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {t.createdByFullName?.trim() || "—"}
                      </td>
                      <td className="px-3 py-2 text-muted-foreground whitespace-nowrap">
                        {formatShort(t.submittedAt)}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${maintenanceStatusBadgeClass(t.status)}`}
                        >
                          {maintenanceStatusLabel(t.status)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <MaintenanceTablePagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      ) : null}

      {!listLoading && viewMode === "list" && rows.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-border">
          <ul className="space-y-3 p-3">
            {rows.map((t) => (
              <li key={t.id}>
                {canOpenTicketDetail ? (
                  <Link
                    to={`/maintenance/tickets/${t.id}`}
                    className="block rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/30"
                  >
                    <InboxTicketCardBody t={t} />
                  </Link>
                ) : (
                  <div className="block rounded-2xl border border-border bg-card p-4 shadow-sm">
                    <InboxTicketCardBody t={t} />
                  </div>
                )}
              </li>
            ))}
          </ul>
          <MaintenanceTablePagination
            page={page}
            pageSize={pageSize}
            totalCount={totalCount}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        </div>
      ) : null}

      {!listLoading && !ticketsQuery.isError && totalCount === 0 ? (
        <p className="text-sm text-muted-foreground">
          {statusFilter === "ALL" ? "No requests yet." : "No requests match this status."}
        </p>
      ) : null}
    </div>
  );
}

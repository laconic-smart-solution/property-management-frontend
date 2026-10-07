import { Link, Navigate, useParams } from "react-router-dom";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Button } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import {
  ArrowLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  Wrench,
} from "lucide-react";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import {
  leaseContractHasMaintenanceEntity,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import {
  maintenanceStatusBadgeClass,
  maintenanceStatusLabel,
} from "../lib/maintenance-display";
import type { MaintenanceTicket } from "../maintenance.types";


function formatSubmitted(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

function previewDescription(text: string, max = 72) {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).trim()}…`;
}

export function LeaseMaintenanceListPage() {  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;
  const { tickets, loading: maintenanceLoading } = useMaintenanceTickets();

  if (leaseId != null && contractId == null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  const loading = leaseQuery.isPending;
  const error = leaseQuery.isError
    ? extractApiErrorMessage(leaseQuery.error)
    : null;
  const idStr = contractId != null ? String(contractId) : "";

  if (!loading && !error && contract == null && contractId != null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (
    !loading &&
    !error &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (
    !loading &&
    !error &&
    contract != null &&
    !leaseContractHasMaintenanceEntity(contract)
  ) {
    return <Navigate to={appHref(`leases/${idStr}`)} replace />;
  }

  const forLease = tickets.filter((t) => t.leaseId === idStr);

  return (
    <div className="mx-auto space-y-8 pb-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
      >
        <Link to={appHref(`leases/${idStr}`)}>
          <ArrowLeft className="size-4" />
          {contract ? leaseListTitle(contract) : "Lease"}
        </Link>
      </Button>

      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/[0.07] via-transparent to-transparent"
          aria-hidden
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              This lease
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Maintenance requests
            </h1>
            {loading ? (
              <div className="mt-2 h-4 w-48 animate-pulse rounded bg-muted" />
            ) : error ? (
              <p className="mt-1 text-sm text-destructive">{error}</p>
            ) : contract ? (
              <p className="mt-1 max-w-md text-sm leading-relaxed text-muted-foreground">
                Track and open requests for{" "}
                <span className="font-medium text-foreground/90">
                  {leaseListTitle(contract)}
                </span>
                .
              </p>
            ) : null}
          </div>
          <Button
            asChild
            className="h-10 shrink-0 gap-2 self-start shadow-sm sm:self-center"
          >
            <Link to={appHref(`leases/${idStr}/maintenance/new`)}>
              <Plus className="size-4" />
              New request
            </Link>
          </Button>
        </div>
      </header>

      {maintenanceLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-border bg-muted/30"
            />
          ))}
        </div>
      ) : forLease.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-muted/15 px-6 py-12 text-center">
          <ClipboardList
            className="mx-auto size-10 text-muted-foreground/60"
            aria-hidden
          />
          <p className="mt-4 text-sm font-medium text-foreground">
            No requests yet
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-muted-foreground">
            When something needs attention in your space, start a request here.
            You will see status updates as the team works on it.
          </p>
          <Button asChild className="mt-6 gap-2">
            <Link to={appHref(`leases/${idStr}/maintenance/new`)}>
              <Wrench className="size-4" />
              Create first request
            </Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {forLease.map((t) => (
            <li key={t.id}>
              <RequestRow ticket={t} idStr={idStr} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function RequestRow({
  ticket,
  idStr,
}: {
  ticket: MaintenanceTicket;
  idStr: string;
}) {  const preview = previewDescription(ticket.description);

  return (
    <Link
      to={appHref(`leases/${idStr}/maintenance/${ticket.id}`)}
      className="group flex gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm transition-all hover:border-primary/25 hover:bg-accent/20 hover:shadow-md"
    >
      <div className="min-w-0 flex-1">
        <p className="font-mono text-xs text-muted-foreground">
          {ticket.ticketNumber}
        </p>
        <p className="mt-1 text-base font-semibold tracking-tight text-foreground">
          {ticket.title}
        </p>
        {preview ? (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {preview}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-muted-foreground">
          Submitted{" "}
          <span className="text-foreground/80">
            {formatSubmitted(ticket.submittedAt)}
          </span>
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${maintenanceStatusBadgeClass(ticket.status)}`}
        >
          {maintenanceStatusLabel(ticket.status)}
        </span>
        <ChevronRight
          className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>
    </Link>
  );
}

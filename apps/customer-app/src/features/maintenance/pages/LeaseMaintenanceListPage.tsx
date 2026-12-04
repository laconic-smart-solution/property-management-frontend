import { Link, Navigate, useParams } from "react-router-dom";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Button, Skeleton } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { ArrowLeft, Plus, Wrench } from "lucide-react";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import {
  leaseContractHasMaintenanceEntity,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { spacesHubHref } from "@customer-app/features/spaces/lib/spaces-hub";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { MaintenanceRequestRow } from "../components/MaintenanceRequestRow";

/** Maintenance requests for a single lease (the cross-lease list lives in My Spaces). */
export function LeaseMaintenanceListPage() {
  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;
  const { tickets, loading: maintenanceLoading } = useMaintenanceTickets();

  if (leaseId != null && contractId == null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  const loading = leaseQuery.isPending;
  const error = leaseQuery.isError ? extractApiErrorMessage(leaseQuery.error) : null;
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

  const forLease = tickets
    .filter((t) => t.leaseId === idStr)
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
      >
        <Link to={spacesHubHref("maintenance")}>
          <ArrowLeft className="size-4" />
          My Spaces
        </Link>
      </Button>

      <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div
          className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/[0.06] via-transparent to-transparent"
          aria-hidden
        />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Maintenance requests
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {contract ? leaseListTitle(contract) : "Requests"}
            </h1>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </div>
          <Button asChild className="gap-2 shadow-sm" disabled={!contract}>
            <Link to={appHref(`leases/${idStr}/maintenance/new`)}>
              <Plus className="size-4" aria-hidden />
              New request
            </Link>
          </Button>
        </div>
      </header>

      {loading || maintenanceLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : forLease.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <Wrench className="mx-auto size-9 text-muted-foreground/60" aria-hidden />
          <p className="mt-3 text-sm font-medium text-foreground">No requests for this space</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Something needs fixing? Send a request and track it here.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {forLease.map((t) => (
            <li key={t.id}>
              <MaintenanceRequestRow
                ticket={t}
                href={appHref(`leases/${idStr}/maintenance/${t.id}`)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

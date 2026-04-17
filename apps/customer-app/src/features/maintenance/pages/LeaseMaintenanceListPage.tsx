import { Link, Navigate, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import { leaseListTitle } from "@customer-app/features/leases/lib/lease-contract-view";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { maintenanceStatusBadgeClass, maintenanceStatusLabel } from "../lib/maintenance-display";

export function LeaseMaintenanceListPage() {
  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;
  const { tickets, loading: maintenanceLoading } = useMaintenanceTickets();

  if (leaseId != null && contractId == null) {
    return <Navigate to="/leases" replace />;
  }

  const loading = leaseQuery.isPending;
  const error = leaseQuery.isError ? extractApiErrorMessage(leaseQuery.error) : null;
  const idStr = contractId != null ? String(contractId) : "";

  if (!loading && !error && contract == null && contractId != null) {
    return <Navigate to="/leases" replace />;
  }

  if (!loading && !error && contract != null && isInactiveCustomerLeaseStatus(contract.status)) {
    return <Navigate to="/leases" replace />;
  }

  const forLease = tickets.filter((t) => t.leaseId === idStr);

  return (
    <div className="space-y-4">
      <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2">
        <Link to={`/leases/${idStr}`}>
          ← {contract ? leaseListTitle(contract) : "Lease"}
        </Link>
      </Button>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold">Maintenance requests</h1>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading lease…</p>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : contract ? (
            <p className="text-sm text-muted-foreground">{leaseListTitle(contract)}</p>
          ) : null}
        </div>
        <Button asChild size="sm">
          <Link to={`/leases/${idStr}/maintenance/new`}>New request</Link>
        </Button>
      </div>

      <ul className="space-y-3">
        {maintenanceLoading ? (
          <li className="text-sm text-muted-foreground">Loading maintenance requests…</li>
        ) : null}
        {forLease.map((t) => (
          <li key={t.id}>
            <Link
              to={`/leases/${idStr}/maintenance/${t.id}`}
              className="block rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/30"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</p>
                  <p className="font-medium">{t.title}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${maintenanceStatusBadgeClass(t.status)}`}
                >
                  {maintenanceStatusLabel(t.status)}
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {forLease.length === 0 ? (
        <p className="text-sm text-muted-foreground">No requests for this lease yet.</p>
      ) : null}
    </div>
  );
}

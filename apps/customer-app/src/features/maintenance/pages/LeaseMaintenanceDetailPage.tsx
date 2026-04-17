import { Link, Navigate, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import { leaseListTitle } from "@customer-app/features/leases/lib/lease-contract-view";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { maintenanceStatusBadgeClass, maintenanceStatusLabel } from "../lib/maintenance-display";

function formatLong(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function LeaseMaintenanceDetailPage() {
  const { leaseId, ticketId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;
  const { tickets, loading } = useMaintenanceTickets();

  if (leaseId != null && contractId == null) {
    return <Navigate to="/leases" replace />;
  }

  const idStr = contractId != null ? String(contractId) : "";

  if (!leaseQuery.isPending && !leaseQuery.isError && contract == null && contractId != null) {
    return <Navigate to="/leases" replace />;
  }

  if (
    !leaseQuery.isPending &&
    !leaseQuery.isError &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to="/leases" replace />;
  }

  const ticket = tickets.find((t) => t.id === ticketId && t.leaseId === idStr);

  if (loading && !ticket) {
    return <p className="text-sm text-muted-foreground">Loading request…</p>;
  }

  if (!ticket) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">Request not found.</p>
        <Button asChild variant="outline" size="sm">
          <Link to={`/leases/${idStr}/maintenance`}>Back to list</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2">
        <Link to={`/leases/${idStr}/maintenance`}>← Requests</Link>
      </Button>

      {contract ? (
        <p className="text-xs text-muted-foreground">{leaseListTitle(contract)}</p>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-mono text-sm text-muted-foreground">{ticket.ticketNumber}</p>
          <h1 className="text-lg font-bold">{ticket.title}</h1>
        </div>
        <span
          className={`rounded-full px-2.5 py-1 text-xs font-medium ${maintenanceStatusBadgeClass(ticket.status)}`}
        >
          {maintenanceStatusLabel(ticket.status)}
        </span>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">Details</h2>
        <p className="mt-2 whitespace-pre-wrap text-sm">{ticket.description}</p>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">
        <p>Submitted {formatLong(ticket.submittedAt)}</p>
        <p className="mt-1">Updated {formatLong(ticket.updatedAt)}</p>
      </section>
    </div>
  );
}

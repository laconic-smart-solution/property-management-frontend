import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { Button, Input, Label, Textarea } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { isInactiveCustomerLeaseStatus } from "@customer-app/features/leases/lib/customer-lease-visibility";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import {
  leaseFormDataForContract,
  leaseMaintenanceContextLabel,
} from "@customer-app/features/leases/lib/lease-contract-view";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMaintenanceTickets } from "../context/MaintenanceTicketsContext";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { toCustomerUserView } from "@customer-app/shared/lib/customer-user";

export function LeaseMaintenanceNewPage() {
  const { leaseId } = useParams();
  const navigate = useNavigate();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;
  const { createTicket } = useMaintenanceTickets();
  const session = useAuthSession();
  const user = toCustomerUserView(session);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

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

  const form = contract ? leaseFormDataForContract(contract) : null;
  const leaseLabel = contract ? leaseMaintenanceContextLabel(contract, form) : "";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!contract?.id) return;
    const t = title.trim();
    const d = description.trim();
    if (!t || !d) return;
    const created = await createTicket({
      leaseId: String(contract.id),
      leaseLabel,
      customerName: user.fullName || "Customer",
      title: t,
      description: d,
    });
    navigate(`/leases/${idStr}/maintenance/${created.id}`);
  };

  return (
    <div className="mx-auto max-w-lg space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 h-8 px-2">
        <Link to={`/leases/${idStr}`}>← Lease</Link>
      </Button>

      <div>
        <h1 className="text-lg font-bold">New maintenance request</h1>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading lease…</p>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : (
          <p className="text-sm text-muted-foreground">{leaseLabel}</p>
        )}
      </div>

      <form onSubmit={(e) => void submit(e)} className="space-y-4 rounded-2xl border border-border bg-card p-4">
        <div className="space-y-2">
          <Label htmlFor="mt-title">Title</Label>
          <Input
            id="mt-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Short summary"
            required
            disabled={!contract}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="mt-body">Details</Label>
          <Textarea
            id="mt-body"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue"
            rows={5}
            required
            disabled={!contract}
          />
        </div>
        <div className="flex gap-2 pt-2">
          <Button type="submit" disabled={!contract}>
            Submit request
          </Button>
          <Button type="button" variant="outline" asChild>
            <Link to={`/leases/${idStr}/maintenance`}>Cancel</Link>
          </Button>
        </div>
      </form>
    </div>
  );
}

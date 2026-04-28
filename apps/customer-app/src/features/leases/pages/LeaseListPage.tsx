import { ChevronRight, Eye } from "lucide-react";
import { Link } from "react-router-dom";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import {
  leaseContractPeriodLabel,
  leaseContractRentLabel,
  leaseContractStatusBadgeClass,
  leaseContractStatusLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "../lib/lease-contract-view";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

export function LeaseListPage() {
  const { orgHref } = useCustomerOrganization();
  const q = useCustomerLeaseContractsPage(1, 50);
  const rows = q.data?.data ?? [];
  const loading = q.isPending;
  const error = q.isError ? extractApiErrorMessage(q.error) : null;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-dashed border-border/80 bg-muted/20 px-4 py-3">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Eye className="size-3.5 shrink-0 opacity-80" aria-hidden />
          View only — agreements listed here match your sign-in. For changes, contact your
          property manager.
        </p>
      </div>
      <div>
        <h1 className="text-xl font-bold tracking-tight">My contracts</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Showing service contracts linked to your account.
        </p>
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading contracts…</p>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No contracts found.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((contract) => {
            const id = contract.id;
            if (id == null) return null;
            const form = leaseFormDataForContract(contract);
            return (
              <li key={id}>
                <Link
                  to={orgHref(`leases/${id}`)}
                  className="group block rounded-2xl border border-border/90 bg-card/80 p-4 shadow-none ring-0 transition-colors hover:border-border hover:bg-accent/20"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground">
                        {leaseListTitle(contract)}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {leaseListSubtitle(contract, form)}
                      </p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {leaseContractPeriodLabel(contract, form)}
                      </p>
                      <p className="mt-1 text-xs text-foreground/90">
                        {leaseContractRentLabel(contract, form)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${leaseContractStatusBadgeClass(contract.status)}`}
                      >
                        {leaseContractStatusLabel(contract.status)}
                      </span>
                      <span className="flex items-center gap-0.5 text-xs text-muted-foreground group-hover:text-foreground">
                        View
                        <ChevronRight className="size-3.5 opacity-70" aria-hidden />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

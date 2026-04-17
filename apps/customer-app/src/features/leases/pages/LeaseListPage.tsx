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

export function LeaseListPage() {
  const q = useCustomerLeaseContractsPage(1, 50);
  const rows = q.data?.data ?? [];
  const loading = q.isPending;
  const error = q.isError ? extractApiErrorMessage(q.error) : null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold">My leases</h1>
        <p className="text-sm text-muted-foreground">
          Active lease contracts for your account. Open one for details and maintenance requests.
        </p>
      </div>
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading leases…</p>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No lease contracts found.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((contract) => {
            const id = contract.id;
            if (id == null) return null;
            const form = leaseFormDataForContract(contract);
            return (
              <li key={id}>
                <Link
                  to={`/leases/${id}`}
                  className="block rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:bg-accent/30"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold">{leaseListTitle(contract)}</p>
                      <p className="text-sm text-muted-foreground">{leaseListSubtitle(contract, form)}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {leaseContractPeriodLabel(contract, form)}
                      </p>
                      <p className="mt-1 text-xs font-medium text-foreground">
                        {leaseContractRentLabel(contract, form)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${leaseContractStatusBadgeClass(contract.status)}`}
                    >
                      {leaseContractStatusLabel(contract.status)}
                    </span>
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

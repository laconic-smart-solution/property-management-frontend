import { Link, Navigate, useParams } from "react-router-dom";
import { Button } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { Wrench } from "lucide-react";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { parseLeaseContractRouteId } from "../lib/parse-lease-route-id";
import { isInactiveCustomerLeaseStatus } from "../lib/customer-lease-visibility";
import {
  leaseAgreementTypeLabel,
  leaseContractPeriodLabel,
  leaseContractRentLabel,
  leaseContractStatusBadgeClass,
  leaseContractStatusLabel,
  leaseDepositLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
  premisesLines,
} from "../lib/lease-contract-view";

export function LeaseDetailPage() {
  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const q = useCustomerLeaseContract(contractId);
  const contract = q.data;
  const loading = q.isPending;
  const error = q.isError ? extractApiErrorMessage(q.error) : null;

  if (leaseId != null && contractId == null) {
    return <Navigate to="/leases" replace />;
  }

  if (!loading && !error && contract == null && contractId != null) {
    return <Navigate to="/leases" replace />;
  }

  if (!loading && !error && contract != null && isInactiveCustomerLeaseStatus(contract.status)) {
    return <Navigate to="/leases" replace />;
  }

  const form = contract ? leaseFormDataForContract(contract) : null;
  const idStr = contractId != null ? String(contractId) : "";

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" size="sm" className="-ml-2 mb-2 h-8 px-2">
          <Link to="/leases">← All leases</Link>
        </Button>
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading lease…</p>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : contract ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h1 className="text-xl font-bold">{leaseListTitle(contract)}</h1>
                <p className="text-sm text-muted-foreground">{leaseListSubtitle(contract, form)}</p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${leaseContractStatusBadgeClass(contract.status)}`}
              >
                {leaseContractStatusLabel(contract.status)}
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Term & rent</p>
                <p className="mt-2 text-sm">{leaseContractPeriodLabel(contract, form)}</p>
                <p className="mt-2 font-medium">{leaseContractRentLabel(contract, form)}</p>
                {leaseDepositLabel(contract, form) ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Security deposit: {leaseDepositLabel(contract, form)}
                  </p>
                ) : null}
                <p className="mt-2 text-sm text-muted-foreground">
                  Agreement type: {leaseAgreementTypeLabel(contract.agreementType)}
                </p>
              </section>

              <section className="rounded-2xl border border-border bg-card p-4">
                <p className="text-xs font-semibold uppercase text-muted-foreground">Record</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Contract id: <span className="font-mono text-foreground">{contract.id}</span>
                </p>
                {contract.customerId != null ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Customer id:{" "}
                    <span className="font-mono text-foreground">{contract.customerId}</span>
                  </p>
                ) : null}
                {contract.unitId != null ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Unit id: <span className="font-mono text-foreground">{contract.unitId}</span>
                  </p>
                ) : null}
              </section>
            </div>

            {form ? (
              <>
                <section className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Parties</p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Landlord</p>
                      <p className="text-sm font-medium">{form.landlord.name || "—"}</p>
                      <p className="text-xs text-muted-foreground">{form.landlord.phone}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Tenant</p>
                      <p className="text-sm font-medium">{form.tenant.name || "—"}</p>
                      <p className="text-xs text-muted-foreground">{form.tenant.phone}</p>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Premises</p>
                  <ul className="mt-2 list-inside list-disc space-y-1 text-sm text-muted-foreground">
                    {premisesLines(form).map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl border border-border bg-card p-4">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">Notices & renewal</p>
                  <p className="mt-2 text-sm">
                    Notice period: {form.noticePeriod.value} {form.noticePeriod.unit.toLowerCase()}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Renewal: {form.renewal.type}
                    {form.renewal.noticeMonths != null
                      ? ` · notice ${form.renewal.noticeMonths} mo`
                      : ""}
                  </p>
                </section>
              </>
            ) : (
              <p className="rounded-lg border border-dashed border-border bg-muted/20 px-3 py-2 text-sm text-muted-foreground">
                No embedded contract form data (<code className="text-xs">formDataJson</code>) on
                this record — showing header fields only.
              </p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild className="gap-2">
                <Link to={`/leases/${idStr}/maintenance/new`}>
                  <Wrench className="size-4" />
                  Maintenance request
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to={`/leases/${idStr}/maintenance`}>Requests for this lease</Link>
              </Button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}

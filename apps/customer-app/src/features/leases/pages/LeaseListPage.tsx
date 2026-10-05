import { ChevronRight, Eye } from "lucide-react";
import { appHref } from "@customer-app/shared/lib/app-href";
import type { ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerRentalContractsPage } from "@customer-app/shared/queries/customer-rental-contract.query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@repo/ui";
import { useLeaseListEnrichment } from "../hooks/use-lease-list-enrichment";
import {
  contractLinkedUnitId,
  leaseContractPeriodLabel,
  leaseContractRentLabel,
  leaseContractStatusBadgeClass,
  leaseContractStatusLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "../lib/lease-contract-view";
import {
  rentalContractLifecycleStatus,
  rentalContractLinkedUnitId,
  rentalContractListSubtitle,
  rentalContractListTitle,
  rentalContractPeriodLabel,
  rentalContractRentLabel,
  rentalContractStatusBadgeClass,
  rentalContractStatusLabel,
} from "../lib/rental-contract-view";


type LeaseTab = "rental" | "other";

function parseLeaseTab(raw: string | null): LeaseTab {
  return raw === "other" ? "other" : "rental";
}

function ContractListShell({
  loading,
  error,
  emptyMessage,
  children,
}: {
  loading: boolean;
  error: string | null;
  emptyMessage: string;
  children: ReactNode;
}) {
  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading contracts…</p>;
  }
  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }
  if (children == null) {
    return <p className="text-sm text-muted-foreground">{emptyMessage}</p>;
  }
  return children;
}

export function LeaseListPage() {  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseLeaseTab(searchParams.get("tab"));

  const rentalQ = useCustomerRentalContractsPage(1, 50);
  const otherQ = useCustomerLeaseContractsPage(1, 50);

  const rentalRows = rentalQ.data?.data ?? [];
  const otherRows = otherQ.data?.data ?? [];
  const { unitById, serviceNameById } = useLeaseListEnrichment(rentalRows, otherRows);

  const rentalLoading = rentalQ.isLoading;
  const otherLoading = otherQ.isLoading;
  const rentalError = rentalQ.isError ? extractApiErrorMessage(rentalQ.error) : null;
  const otherError = otherQ.isError ? extractApiErrorMessage(otherQ.error) : null;

  const setTab = (tab: LeaseTab) => {
    setSearchParams(tab === "rental" ? {} : { tab }, { replace: true });
  };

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
        <h1 className="text-xl font-bold tracking-tight">Lease & contract management</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Rental contracts for units and other service agreements linked to your account.
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => setTab(parseLeaseTab(value))}
        className="space-y-4"
      >
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="rental">Rental contracts</TabsTrigger>
          <TabsTrigger value="other">Other leases</TabsTrigger>
        </TabsList>

        <TabsContent value="rental" className="space-y-3">
          <ContractListShell
            loading={rentalLoading}
            error={rentalError}
            emptyMessage="No rental contracts found."
          >
            {rentalRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No rental contracts found.</p>
            ) : (
              <ul className="space-y-3">
                {rentalRows.map((contract) => {
                  const id = contract.id;
                  if (id == null) return null;
                  const status = rentalContractLifecycleStatus(contract);
                  const unitId = rentalContractLinkedUnitId(contract);
                  const unit = unitId != null ? unitById[unitId] : undefined;
                  const labelOptions = { unit };
                  return (
                    <li key={id}>
                      <Link
                        to={appHref(`leases/rental/${id}`)}
                        className="group block rounded-2xl border border-border/90 bg-card/80 p-4 shadow-none ring-0 transition-colors hover:border-border hover:bg-accent/20"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Rental
                            </p>
                            <p className="mt-1 font-semibold text-foreground">
                              {rentalContractListTitle(contract, labelOptions)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {rentalContractListSubtitle(contract, labelOptions)}
                            </p>
                            <p className="mt-2 text-xs text-muted-foreground">
                              {rentalContractPeriodLabel(contract)}
                            </p>
                            <p className="mt-1 text-xs text-foreground/90">
                              {rentalContractRentLabel(contract)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs font-medium ${rentalContractStatusBadgeClass(status)}`}
                            >
                              {rentalContractStatusLabel(status)}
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
          </ContractListShell>
        </TabsContent>

        <TabsContent value="other" className="space-y-3">
          <ContractListShell
            loading={otherLoading}
            error={otherError}
            emptyMessage="No contracts found."
          >
            {otherRows.length === 0 ? (
              <p className="text-sm text-muted-foreground">No contracts found.</p>
            ) : (
              <ul className="space-y-3">
                {otherRows.map((contract) => {
                  const id = contract.id;
                  if (id == null) return null;
                  const form = leaseFormDataForContract(contract);
                  const unitId = contractLinkedUnitId(contract, form);
                  const unit = unitId != null ? unitById[unitId] : undefined;
                  const labelOptions = { unit, serviceNameById };
                  return (
                    <li key={id}>
                      <Link
                        to={appHref(`leases/${id}`)}
                        className="group block rounded-2xl border border-border/90 bg-card/80 p-4 shadow-none ring-0 transition-colors hover:border-border hover:bg-accent/20"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Service agreement
                            </p>
                            <p className="mt-1 font-semibold text-foreground">
                              {leaseListTitle(contract, labelOptions)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {leaseListSubtitle(contract, form, labelOptions)}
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
          </ContractListShell>
        </TabsContent>
      </Tabs>
    </div>
  );
}

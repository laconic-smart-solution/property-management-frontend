import { useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, FileText, Home, Eye } from "lucide-react";
import { Button, Skeleton, cn } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useCustomerLeaseContractsPage } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerRentalContractsPage } from "@customer-app/shared/queries/customer-rental-contract.query";
import { useLeaseListEnrichment } from "@customer-app/features/leases/hooks/use-lease-list-enrichment";
import {
  contractLinkedUnitId,
  leaseContractPeriodLabel,
  leaseContractRentLabel,
  leaseContractStatusBadgeClass,
  leaseContractStatusLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "@customer-app/features/leases/lib/lease-contract-view";
import {
  rentalContractLifecycleStatus,
  rentalContractLinkedUnitId,
  rentalContractListSubtitle,
  rentalContractListTitle,
  rentalContractPeriodLabel,
  rentalContractRentLabel,
  rentalContractStatusBadgeClass,
  rentalContractStatusLabel,
} from "@customer-app/features/leases/lib/rental-contract-view";

type ContractKind = "rental" | "service";
type KindFilter = "all" | ContractKind;

type ContractRow = {
  key: string;
  kind: ContractKind;
  to: string;
  title: string;
  subtitle: string;
  period: string;
  rent: string;
  statusLabel: string;
  statusClass: string;
};

const FILTERS: { value: KindFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "rental", label: "Rentals" },
  { value: "service", label: "Service agreements" },
];

function ContractCard({ row }: { row: ContractRow }) {
  const Icon = row.kind === "rental" ? Home : FileText;
  return (
    <Link
      to={row.to}
      className="group flex gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/30 hover:bg-accent/20 sm:p-5"
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {row.kind === "rental" ? "Rental contract" : "Service agreement"}
        </p>
        <p className="mt-1 text-base font-semibold tracking-tight text-foreground">
          {row.title}
        </p>
        <p className="mt-0.5 text-sm text-muted-foreground">{row.subtitle}</p>
        <p className="mt-2 text-xs text-muted-foreground">{row.period}</p>
        <p className="mt-0.5 text-xs font-medium text-foreground/90">{row.rent}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between gap-2">
        <span
          className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", row.statusClass)}
        >
          {row.statusLabel}
        </span>
        <ChevronRight
          className="size-5 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </div>
    </Link>
  );
}

/** My Spaces → Contracts tab: rental contracts + service agreements in one list. */
export function ContractsPanel() {
  const [filter, setFilter] = useState<KindFilter>("all");

  const rentalQ = useCustomerRentalContractsPage(1, 50);
  const otherQ = useCustomerLeaseContractsPage(1, 50);
  const rentalRows = rentalQ.data?.data ?? [];
  const otherRows = otherQ.data?.data ?? [];
  const { unitById, serviceNameById } = useLeaseListEnrichment(rentalRows, otherRows);

  const loading = rentalQ.isLoading || otherQ.isLoading;
  const error = rentalQ.isError
    ? extractApiErrorMessage(rentalQ.error)
    : otherQ.isError
      ? extractApiErrorMessage(otherQ.error)
      : null;

  const rows: ContractRow[] = [];
  for (const contract of rentalRows) {
    if (contract.id == null) continue;
    const unitId = rentalContractLinkedUnitId(contract);
    const unit = unitId != null ? unitById[unitId] : undefined;
    const status = rentalContractLifecycleStatus(contract);
    rows.push({
      key: `rental-${contract.id}`,
      kind: "rental",
      to: appHref(`leases/rental/${contract.id}`),
      title: rentalContractListTitle(contract, { unit }),
      subtitle: rentalContractListSubtitle(contract, { unit }),
      period: rentalContractPeriodLabel(contract),
      rent: rentalContractRentLabel(contract),
      statusLabel: rentalContractStatusLabel(status),
      statusClass: rentalContractStatusBadgeClass(status),
    });
  }
  for (const contract of otherRows) {
    if (contract.id == null) continue;
    const form = leaseFormDataForContract(contract);
    const unitId = contractLinkedUnitId(contract, form);
    const unit = unitId != null ? unitById[unitId] : undefined;
    const options = { serviceNameById, unit };
    rows.push({
      key: `service-${contract.id}`,
      kind: "service",
      to: appHref(`leases/${contract.id}`),
      title: leaseListTitle(contract, options),
      subtitle: leaseListSubtitle(contract, form, options),
      period: leaseContractPeriodLabel(contract, form),
      rent: leaseContractRentLabel(contract, form),
      statusLabel: leaseContractStatusLabel(contract.status),
      statusClass: leaseContractStatusBadgeClass(contract.status),
    });
  }

  const visible = filter === "all" ? rows : rows.filter((r) => r.kind === filter);

  return (
    <div className="space-y-4">
      <p className="flex items-start gap-2 rounded-xl border border-dashed border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
        <Eye className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        View only — agreements listed here match your sign-in. For changes, contact your
        property manager.
      </p>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter contracts">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            type="button"
            size="sm"
            variant={filter === f.value ? "default" : "outline"}
            className="rounded-full"
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      ) : error ? (
        <p className="text-sm text-destructive">{error}</p>
      ) : visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-12 text-center">
          <FileText className="mx-auto size-9 text-muted-foreground/60" aria-hidden />
          <p className="mt-3 text-sm font-medium text-foreground">No contracts yet</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Rental contracts and service agreements appear here once your property team
            issues them.
          </p>
          <Button asChild variant="outline" className="mt-5">
            <Link to={appHref("explore/units")}>Explore spaces</Link>
          </Button>
        </div>
      ) : (
        <ul className="space-y-3">
          {visible.map((row) => (
            <li key={row.key}>
              <ContractCard row={row} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

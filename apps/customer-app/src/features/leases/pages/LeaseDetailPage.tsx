import type { ComponentType, ReactNode } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { Button, RichTextAnswerDisplay } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  ClipboardList,
  Eye,
  FileText,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { parseLeaseContractRouteId } from "../lib/parse-lease-route-id";
import { isInactiveCustomerLeaseStatus } from "../lib/customer-lease-visibility";
import {
  leaseAgreementTypeLabel,
  leaseContractHasMaintenanceEntity,
  leaseContractPeriodLabel,
  leaseContractRentLabel,
  leaseContractStatusBadgeClass,
  leaseContractStatusLabel,
  leaseDepositLabel,
  leaseFormDataForContract,
  leaseListSubtitle,
  leaseListTitle,
} from "../lib/lease-contract-view";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";

function SectionTitle({
  icon: Icon,
  children,
}: {
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
}) {
  return (
    <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
      <Icon className="size-4 shrink-0 text-primary" aria-hidden />
      {children}
    </h2>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      <span className="min-w-28 text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <div className="min-w-0 flex-1 text-sm text-foreground">{value}</div>
    </div>
  );
}

export function LeaseDetailPage() {
  const { orgHref } = useCustomerOrganization();
  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const q = useCustomerLeaseContract(contractId);
  const contract = q.data;
  const loading = q.isPending;
  const error = q.isError ? extractApiErrorMessage(q.error) : null;

  if (leaseId != null && contractId == null) {
    return <Navigate to={orgHref("leases")} replace />;
  }

  if (!loading && !error && contract == null && contractId != null) {
    return <Navigate to={orgHref("leases")} replace />;
  }

  if (
    !loading &&
    !error &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to={orgHref("leases")} replace />;
  }

  const form = contract ? leaseFormDataForContract(contract) : null;
  const period = contract ? leaseContractPeriodLabel(contract, form) : "";
  const rent = contract ? leaseContractRentLabel(contract, form) : "";
  const deposit = contract ? leaseDepositLabel(contract, form) : null;
  const agreementType = contract
    ? leaseAgreementTypeLabel(contract.agreementType)
    : "—";

  return (
    <div className="mx-auto pb-10">
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 mb-4 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
        >
          <Link to={orgHref("leases")}>
            <ArrowLeft className="size-4" />
            All contracts
          </Link>
        </Button>

        {loading ? (
          <div className="space-y-3 animate-pulse rounded-2xl border border-border bg-card p-8">
            <div className="h-8 w-48 rounded-md bg-muted" />
            <div className="h-4 w-full max-w-md rounded-md bg-muted" />
            <div className="h-24 rounded-xl bg-muted/60" />
          </div>
        ) : error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : contract ? (
          <div className="space-y-4">
            {/* Hero */}
            <header className="relative overflow-hidden rounded-2xl border border-dashed border-border/90 bg-card/90 p-6 sm:p-8">
              <div
                className="pointer-events-none absolute inset-0 bg-linear-to-br from-muted/40 via-transparent to-transparent"
                aria-hidden
              />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <p className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <span>Contract</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5 font-normal normal-case tracking-normal text-muted-foreground ring-1 ring-border">
                      <Eye className="size-3" aria-hidden />
                      View only
                    </span>
                  </p>
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {leaseListTitle(contract)}
                  </h1>
                  <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
                    {leaseListSubtitle(contract, form)}
                  </p>
                </div>
                <span
                  className={`shrink-0 self-start rounded-full px-3 py-1 text-xs font-semibold ${leaseContractStatusBadgeClass(contract.status)}`}
                >
                  {leaseContractStatusLabel(contract.status)}
                </span>
              </div>
            </header>

            {/* Key terms — single scannable card */}
            <section className="rounded-2xl border border-border/90 bg-card/80 p-6">
              <SectionTitle icon={ClipboardList}>Key terms</SectionTitle>
              <div className="mt-5 space-y-5">
                <div className="flex gap-4">
                  <CalendarDays
                    className="mt-0.5 size-5 shrink-0 text-primary/80"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <DetailRow label="Contract period" value={period} />
                  </div>
                </div>
                <div className="border-t border-border pt-5">
                  <div className="flex gap-4">
                    <Banknote
                      className="mt-0.5 size-5 shrink-0 text-primary/80"
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1 space-y-3">
                      <DetailRow
                        label="Billing"
                        value={
                          <span className="text-base font-semibold tabular-nums">
                            {rent}
                          </span>
                        }
                      />
                      {deposit ? (
                        <DetailRow label="Security deposit" value={deposit} />
                      ) : null}
                      <DetailRow label="Agreement type" value={agreementType} />
                      <DetailRow
                        label="Billing cycle"
                        value={contract.billingCycle || "—"}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {contract.additionalFormValues != null &&
            contract.additionalFormValues.length > 0 ? (
              <section className="rounded-2xl border border-border/90 bg-card/80 p-6">
                <SectionTitle icon={FileText}>Additional details</SectionTitle>
                <div className="mt-4 space-y-3">
                  {contract.additionalFormValues.map((row, i) => (
                    <DetailRow
                      key={row.id ?? `${row.fieldName ?? "field"}-${i}`}
                      label={row.fieldName?.trim() || "Field"}
                      value={
                        <RichTextAnswerDisplay content={row.valueText} mode="auto" />
                      }
                    />
                  ))}
                </div>
              </section>
            ) : null}

            <section className="rounded-2xl border border-dashed border-border/80 bg-muted/15 p-6">
              <SectionTitle icon={RefreshCw}>Terms</SectionTitle>
              <div className="mt-4 space-y-3">
                <DetailRow
                  label="Renewal"
                  value={
                    contract.renew == null ? "—" : contract.renew ? "Yes" : "No"
                  }
                />
                <DetailRow
                  label="Notice period"
                  value={
                    contract.cancellationNoticePeriod != null
                      ? `${contract.cancellationNoticePeriod} days`
                      : "—"
                  }
                />
              </div>
            </section>

            {contract.id != null &&
            leaseContractHasMaintenanceEntity(contract) ? (
              <section className="rounded-2xl border border-border/90 bg-card/80 p-6">
                <SectionTitle icon={Wrench}>Maintenance</SectionTitle>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
                  Something needs repair or inspection at this leased space?
                  Track requests here or submit a new one for your contract.
                </p>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <Button asChild className="gap-2 shadow-sm">
                    <Link
                      to={orgHref(`leases/${String(contract.id)}/maintenance`)}
                    >
                      View maintenance requests
                    </Link>
                  </Button>
                  <Button variant="outline" asChild className="gap-2">
                    <Link
                      to={orgHref(`leases/${String(contract.id)}/maintenance/new`)}
                    >
                      New maintenance request
                    </Link>
                  </Button>
                </div>
              </section>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

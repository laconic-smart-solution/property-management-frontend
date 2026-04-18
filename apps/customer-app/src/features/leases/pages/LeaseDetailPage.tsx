import type { ComponentType, ReactNode } from "react";
import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { downloadLeasePdf, parseLeaseFormJsonForPdf } from "@repo/lease-pdf";
import { Button, showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import {
  ArrowLeft,
  Banknote,
  Building2,
  CalendarDays,
  ClipboardList,
  Download,
  Eye,
  FileText,
  RefreshCw,
  Users,
  Wrench,
} from "lucide-react";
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
      <span className="min-w-[7rem] text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <span className="text-sm text-foreground">{value}</span>
    </div>
  );
}

export function LeaseDetailPage() {
  const { leaseId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const [leasePdfBusy, setLeasePdfBusy] = useState(false);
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

  if (
    !loading &&
    !error &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to="/leases" replace />;
  }

  const form = contract ? leaseFormDataForContract(contract) : null;
  const idStr = contractId != null ? String(contractId) : "";
  const period = contract ? leaseContractPeriodLabel(contract, form) : "";
  const rent = contract ? leaseContractRentLabel(contract, form) : "";
  const deposit = contract ? leaseDepositLabel(contract, form) : null;
  const agreementType = contract
    ? leaseAgreementTypeLabel(contract.agreementType)
    : "—";

  const pdfData = contract
    ? parseLeaseFormJsonForPdf(contract.formDataJson)
    : null;
  const pdfBasename =
    contract?.contractNumber?.trim().replace(/[^\w.-]+/g, "_") ||
    (contractId != null ? `lease-contract-${contractId}` : "lease-agreement");

  async function handleLeasePdfDownload() {
    if (!pdfData) {
      showToast.error({
        title: "No agreement form data",
        description: "This lease does not have saved agreement details yet.",
      });
      return;
    }
    setLeasePdfBusy(true);
    try {
      await downloadLeasePdf(pdfData, `${pdfBasename}.pdf`);
    } catch {
      showToast.error({ title: "Could not download agreement PDF" });
    } finally {
      setLeasePdfBusy(false);
    }
  }

  return (
    <div className="mx-auto pb-10">
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 mb-4 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
        >
          <Link to="/leases">
            <ArrowLeft className="size-4" />
            All leases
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
            <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <div
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.07] via-transparent to-transparent"
                aria-hidden
              />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Lease agreement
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
              {form ? (
                <div className="relative mt-5 flex flex-wrap gap-2 border-t border-border/70 pt-5">
                  {pdfData ? (
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                    >
                      <Link to={`/leases/${idStr}/agreement-preview`}>
                        <Eye className="size-4" aria-hidden />
                        Preview agreement
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() =>
                        showToast.error({
                          title: "No agreement form data",
                          description:
                            "Saved agreement details are required to preview or download.",
                        })
                      }
                    >
                      <Eye className="size-4" aria-hidden />
                      Preview agreement
                    </Button>
                  )}
                </div>
              ) : null}
            </header>

            {/* Key terms — single scannable card */}
            <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <SectionTitle icon={ClipboardList}>Key terms</SectionTitle>
              <div className="mt-5 space-y-5">
                <div className="flex gap-4">
                  <CalendarDays
                    className="mt-0.5 size-5 shrink-0 text-primary/80"
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1">
                    <DetailRow label="Lease period" value={period} />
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
                        label="Monthly rent"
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
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {form ? (
              <>
                <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <SectionTitle icon={Users}>Parties</SectionTitle>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-border/80 bg-muted/25 p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        Landlord
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-foreground">
                        {form.landlord.name || "—"}
                      </p>
                      {form.landlord.phone ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {form.landlord.phone}
                        </p>
                      ) : null}
                    </div>
                    <div className="rounded-xl border border-border/80 bg-muted/25 p-4">
                      <p className="text-xs font-medium text-muted-foreground">
                        Tenant
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-foreground">
                        {form.tenant.name || "—"}
                      </p>
                      {form.tenant.phone ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {form.tenant.phone}
                        </p>
                      ) : null}
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                  <SectionTitle icon={Building2}>Premises</SectionTitle>
                  <ul className="mt-4 space-y-2.5 border-l-2 border-primary/25 pl-4">
                    {premisesLines(form).map((line) => (
                      <li
                        key={line}
                        className="text-sm leading-relaxed text-muted-foreground"
                      >
                        <span className="text-foreground/90">{line}</span>
                      </li>
                    ))}
                  </ul>
                </section>

                <section className="rounded-2xl border border-border bg-muted/20 p-6">
                  <SectionTitle icon={RefreshCw}>
                    Notices &amp; renewal
                  </SectionTitle>
                  <div className="mt-4 space-y-3">
                    <DetailRow
                      label="Notice period"
                      value={`${form.noticePeriod.value} ${form.noticePeriod.unit.toLowerCase()}`}
                    />
                    <DetailRow
                      label="Renewal"
                      value={
                        <>
                          {form.renewal.type}
                          {form.renewal.noticeMonths != null
                            ? ` · ${form.renewal.noticeMonths} month notice`
                            : null}
                        </>
                      }
                    />
                  </div>
                </section>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-border bg-muted/15 px-5 py-6">
                <div className="flex gap-3">
                  <FileText
                    className="size-5 shrink-0 text-muted-foreground"
                    aria-hidden
                  />
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Extended agreement details are not available for this record
                    yet. If something looks wrong, contact your property
                    manager.
                  </p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="rounded-2xl border border-border bg-gradient-to-b from-card to-muted/20 p-6 shadow-sm">
              <p className="text-sm font-medium text-foreground">
                Need something fixed?
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Submit a maintenance request tied to this lease. You can track
                status from your requests list.
              </p>
              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                <Button asChild className="gap-2 shadow-sm">
                  <Link to={`/leases/${idStr}/maintenance/new`}>
                    <Wrench className="size-4" />
                    New maintenance request
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="border-border bg-background"
                >
                  <Link to={`/leases/${idStr}/maintenance`}>
                    View my requests
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

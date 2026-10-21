import type { ComponentType, ReactNode } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import {
  Button,
  cn,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  RichTextAnswerDisplay,
  showToast,
  Skeleton,
} from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  ClipboardList,
  Eye,
  FileDown,
  FileText,
  Hash,
  Layers,
  ListOrdered,
  MapPin,
  Receipt,
  RefreshCw,
  Wrench,
} from "lucide-react";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useCustomerContractLinkedServiceOffers } from "@customer-app/shared/queries/customer-svo-service-offer.query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerLeaseContractService } from "@customer-app/shared/services/customer-lease-contract.service";
import type { CustomerSvoServiceOfferDetail } from "@customer-app/shared/services/customer-svo-service-offer.service";
import { useQuery } from "@tanstack/react-query";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { parseLeaseContractRouteId } from "../lib/parse-lease-route-id";
import { isInactiveCustomerLeaseStatus } from "../lib/customer-lease-visibility";
import {
  billingCycleNarration,
  contractBundledServiceOfferIds,
  contractLinkedUnitId,
  formatServiceContractPaymentPercent,
  humanizeAdditionalFormFieldLabel,
  humanizeBillingCycle,
  humanizeCatalogBillingCycle,
  leaseAgreementTypeLabel,
  leaseContractHasMaintenanceEntity,
  leaseContractPeriodLabel,
  leaseContractPaymentAmountLabel,
  leaseContractPrimaryRentLine,
  leaseContractStatusBadgeClass,
  leaseContractStatusLabel,
  leaseDepositLabel,
  leaseFormDataForContract,
  leaseFormHasPaymentDetailsSection,
  leaseFormLatePaymentLine,
  leaseFormServiceChargeRows,
  leaseFormUtilitiesLine,
  leaseIsoDateLabel,
  leaseListSubtitle,
  leaseListTitle,
  leaseMaintenanceFeeSummaryLines,
  leasePaymentHintLines,
  premisesLines,
} from "../lib/lease-contract-view";


const THB_FORMAT = new Intl.NumberFormat(undefined, {
  style: "currency",
  currency: "THB",
  maximumFractionDigits: 0,
});

/** Show truncated preview + “View detail” when description is long or multi-line. */
const SERVICE_OFFER_DESCRIPTION_DETAIL_THRESHOLD = 72;

function catalogOfferStatusClass(status: string): string {
  const u = status.trim().toUpperCase();
  if (u === "ACTIVE") {
    return "bg-emerald-50 text-emerald-950 ring-emerald-200 dark:bg-emerald-950/35 dark:text-emerald-100 dark:ring-emerald-800/80";
  }
  if (u === "INACTIVE") {
    return "bg-muted text-muted-foreground ring-border";
  }
  return "bg-muted/80 text-muted-foreground ring-border";
}

function serviceOfferDescriptionWantsDetail(desc: string): boolean {
  const t = desc.trim();
  if (!t) return false;
  if (t.length > SERVICE_OFFER_DESCRIPTION_DETAIL_THRESHOLD) return true;
  return /\r?\n/.test(t);
}

function SectionTitle({
  icon: Icon,
  children,
  description,
}: {
  icon: ComponentType<{ className?: string }>;
  children: ReactNode;
  description?: ReactNode;
}) {
  return (
    <div className="space-y-1">
      <h2 className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
        <Icon className="size-4 shrink-0 text-primary" aria-hidden />
        {children}
      </h2>
      {description ? (
        <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
      ) : null}
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:gap-3">
      <span className="min-w-[8.5rem] text-xs font-medium text-muted-foreground">
        {label}
      </span>
      <div className="min-w-0 flex-1 text-sm text-foreground">{value}</div>
    </div>
  );
}

function ReferenceChips({
  serviceLabel,
  locationLabel,
}: {
  serviceLabel?: string | null;
  locationLabel?: string | null;
}) {
  const parts: { key: string; label: string }[] = [];
  const svc = serviceLabel?.trim();
  const loc = locationLabel?.trim();
  if (svc) parts.push({ key: "svc", label: svc });
  if (loc) parts.push({ key: "loc", label: loc });
  if (parts.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {parts.map((p) => (
        <span
          key={p.key}
          className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground ring-1 ring-border"
        >
          <Hash className="size-3 opacity-70" aria-hidden />
          {p.label}
        </span>
      ))}
    </div>
  );
}

export function LeaseDetailPage() {  const { leaseId } = useParams();
  const [pdfLoading, setPdfLoading] = useState(false);
  const [serviceOfferDetailDialog, setServiceOfferDetailDialog] =
    useState<CustomerSvoServiceOfferDetail | null>(null);
  const contractId = parseLeaseContractRouteId(leaseId);
  const q = useCustomerLeaseContract(contractId);
  const contract = q.data;
  const loading = q.isPending;
  const error = q.isError ? extractApiErrorMessage(q.error) : null;

  const bundledOfferIds = useMemo(
    () => (contract != null ? contractBundledServiceOfferIds(contract) : []),
    [contract],
  );
  const serviceOfferQueries = useCustomerContractLinkedServiceOffers(
    bundledOfferIds.length > 0 ? bundledOfferIds : undefined,
  );
  const serviceNameById = useMemo(() => {
    const map: Record<number, string> = {};
    bundledOfferIds.forEach((id, index) => {
      const name = serviceOfferQueries[index]?.data?.serviceName?.trim();
      if (name) map[id] = name;
    });
    return map;
  }, [bundledOfferIds, serviceOfferQueries]);

  const formForLabels = contract ? leaseFormDataForContract(contract) : null;
  const linkedUnitId =
    contract != null ? contractLinkedUnitId(contract, formForLabels) : null;
  const linkedUnitQ = useQuery({
    queryKey: customerKeys.explore.detail(String(linkedUnitId ?? "")),
    queryFn: () => prtyUnitService.getById(linkedUnitId!),
    enabled: linkedUnitId != null,
    staleTime: 60_000,
  });
  const listLabelOptions = useMemo(
    () => ({
      serviceNameById,
      unit: linkedUnitQ.data ?? null,
    }),
    [serviceNameById, linkedUnitQ.data],
  );

  if (leaseId != null && contractId == null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (!loading && !error && contract == null && contractId != null) {
    return <Navigate to={appHref("leases")} replace />;
  }

  if (
    !loading &&
    !error &&
    contract != null &&
    isInactiveCustomerLeaseStatus(contract.status)
  ) {
    return <Navigate to={appHref("leases")} replace />;
  }

  const form = contract ? leaseFormDataForContract(contract) : null;
  const period = contract ? leaseContractPeriodLabel(contract, form) : "";
  const primaryRent =
    contract != null ? leaseContractPrimaryRentLine(contract, form) : null;
  const paymentAmountLabel =
    contract != null ? leaseContractPaymentAmountLabel(contract) : "Rent amount";
  const billingCycleHuman =
    contract != null ? humanizeBillingCycle(contract.billingCycle) : null;
  const deposit = contract ? leaseDepositLabel(contract, form) : null;
  const agreementType = contract
    ? leaseAgreementTypeLabel(contract.agreementType)
    : "—";
  const premises = form ? premisesLines(form) : [];
  const paymentHints = leasePaymentHintLines(form);
  const paymentMilestones =
    contract?.paymentTerms?.filter((t) => t?.deliverables?.trim()) ?? [];
  const hasPaymentMilestones = paymentMilestones.length > 0;
  const cycleNarration = contract
    ? billingCycleNarration(contract.billingCycle, {
        hasCustomPaymentTerms: hasPaymentMilestones,
      })
    : null;
  const showFormPaymentSection = leaseFormHasPaymentDetailsSection(form);
  const utilitiesLine = leaseFormUtilitiesLine(form);
  const latePaymentLine = leaseFormLatePaymentLine(form);
  const serviceChargeRows = leaseFormServiceChargeRows(form);
  const maintenanceFeeLines =
    contract != null ? leaseMaintenanceFeeSummaryLines(contract) : [];
  const showServiceChargesSection =
    serviceChargeRows.length > 0 || maintenanceFeeLines.length > 0;
  const agreementDateLabel = contract
    ? leaseIsoDateLabel(contract.agreementDate ?? null)
    : null;
  const invoiceDueLabel = contract
    ? contract.invoiceDueDayOfMonth != null &&
        Number.isFinite(contract.invoiceDueDayOfMonth) &&
        contract.invoiceDueDayOfMonth >= 1 &&
        contract.invoiceDueDayOfMonth <= 31
      ? `Day ${contract.invoiceDueDayOfMonth} of each billing cycle`
      : leaseIsoDateLabel(contract.invoiceDueDate ?? null)
    : null;

  const cid = contract?.id;
  const canDownloadAdditionalFormPdf =
    cid != null &&
    Number.isFinite(cid) &&
    contract?.additionalFormId != null &&
    Number.isFinite(contract.additionalFormId);

  async function onDownloadAdditionalFormPdf() {
    if (cid == null || !canDownloadAdditionalFormPdf) return;
    setPdfLoading(true);
    try {
      const blob = await customerLeaseContractService.getAdditionalFormPdfBlob(cid);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `contract-${cid}-additional-form.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) {
      showToast.error({
        title: "Could not download PDF",
        description: extractApiErrorMessage(e),
      });
    } finally {
      setPdfLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl pb-10">
      <div>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 mb-4 h-9 gap-1.5 px-2 text-muted-foreground hover:text-foreground"
        >
          <Link to={appHref("leases")}>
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
          <div className="space-y-5">
            <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <div
                className="pointer-events-none absolute inset-0 bg-linear-to-br from-primary/[0.06] via-transparent to-transparent dark:from-primary/[0.09]"
                aria-hidden
              />
              <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-3">
                  <p className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    <span>Your agreement</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted/80 px-2 py-0.5 font-normal normal-case tracking-normal text-muted-foreground ring-1 ring-border">
                      <Eye className="size-3" aria-hidden />
                      View only
                    </span>
                  </p>
                  <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                    {leaseListTitle(contract, listLabelOptions)}
                  </h1>
                  <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                    {leaseListSubtitle(contract, form, listLabelOptions)}
                  </p>
                  <ReferenceChips
                    serviceLabel={Object.values(serviceNameById)[0] ?? null}
                    locationLabel={
                      linkedUnitQ.data?.floorDisplayName?.trim() ??
                      linkedUnitQ.data?.name?.trim() ??
                      null
                    }
                  />
                </div>
                <div className="flex shrink-0 flex-col items-stretch gap-2 sm:items-end">
                  <span
                    className={`self-start rounded-full px-3 py-1 text-xs font-semibold sm:self-end ${leaseContractStatusBadgeClass(contract.status)}`}
                  >
                    {leaseContractStatusLabel(contract.status)}
                  </span>
                  {contract.organizationId != null ? (
                    <Button asChild variant="outline" size="sm" className="gap-2 shadow-sm">
                      <Link to={appHref(`messages?org=${contract.organizationId}`)}>Chat</Link>
                    </Button>
                  ) : null}
                  {canDownloadAdditionalFormPdf ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="gap-2 shadow-sm"
                      disabled={pdfLoading}
                      onClick={() => void onDownloadAdditionalFormPdf()}
                    >
                      <FileDown className="size-4 shrink-0" aria-hidden />
                      {pdfLoading ? "Preparing…" : "Download PDF"}
                    </Button>
                  ) : null}
                </div>
              </div>
            </header>

            {bundledOfferIds.length > 0 ? (
              <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
                <SectionTitle
                  icon={Layers}
                  description="Services from your provider’s catalog that this contract covers. Prices shown are standard list amounts; invoiced totals may differ."
                >
                  {bundledOfferIds.length > 1 ? "Services on this agreement" : "Service on this agreement"}
                </SectionTitle>
                <div
                  className={cn(
                    "mt-5 grid gap-4",
                    bundledOfferIds.length === 1
                      ? "grid-cols-1"
                      : "sm:grid-cols-2 xl:grid-cols-3",
                  )}
                >
                  {bundledOfferIds.map((offerId, offerIndex) => {
                    const sq = serviceOfferQueries[offerIndex];
                    if (sq.isLoading) {
                      return (
                        <div
                          key={offerId}
                          className="flex h-[18rem] flex-col rounded-xl border border-border/90 bg-muted/20"
                        >
                          <Skeleton className="h-11 w-full rounded-none rounded-t-xl" />
                          <div className="space-y-2 p-4">
                            <Skeleton className="h-4 w-4/5" />
                            <Skeleton className="h-4 w-3/5" />
                            <Skeleton className="h-4 w-2/5" />
                          </div>
                        </div>
                      );
                    }
                    if (sq.isError) {
                      return (
                        <div
                          key={offerId}
                          className="flex h-[18rem] flex-col justify-center rounded-xl border border-destructive/35 bg-destructive/5 p-4"
                        >
                          <p className="text-sm font-medium text-foreground">
                            Service #{offerId}
                          </p>
                          <p className="mt-2 text-xs text-destructive">
                            {extractApiErrorMessage(sq.error)}
                          </p>
                        </div>
                      );
                    }
                    const d = sq.data;
                    if (!d) return null;
                    const bill = humanizeCatalogBillingCycle(d.billingCycle);
                    const unit = d.unitOfMeasurement?.trim();
                    const desc = d.description?.trim();
                    const descWantsDetail = desc != null && serviceOfferDescriptionWantsDetail(desc);
                    return (
                      <article
                        key={offerId}
                        className="flex h-[18rem] flex-col overflow-hidden rounded-xl border border-border/90 bg-linear-to-b from-muted/25 to-card shadow-sm ring-1 ring-border/60"
                      >
                        <div className="shrink-0 border-b border-border/80 bg-card/90 px-4 py-3">
                          <div className="flex items-center justify-between gap-2">
                            <h3
                              className="line-clamp-1 min-w-0 flex-1 text-base font-semibold leading-tight tracking-tight text-foreground"
                              title={
                                d.serviceName?.trim() || `Service #${offerId}`
                              }
                            >
                              {d.serviceName?.trim() || `Service #${offerId}`}
                            </h3>
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1",
                                catalogOfferStatusClass(d.status ?? ""),
                              )}
                            >
                              {d.status ?? "—"}
                            </span>
                          </div>
                          <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                            {d.serviceCode?.trim() || "—"}
                          </p>
                        </div>
                        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-4 py-3 text-sm">
                          <div className="shrink-0 space-y-3">
                            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border/60 pb-3">
                              <span className="text-xs font-medium text-muted-foreground">
                                List price
                              </span>
                              <span className="text-base font-semibold tabular-nums text-foreground">
                                {THB_FORMAT.format(Number(d.standardPriceThb) || 0)}
                              </span>
                            </div>
                            <div className="grid gap-2 text-xs sm:grid-cols-2">
                              <div>
                                <p className="font-medium text-muted-foreground">
                                  Billing
                                </p>
                                <p className="mt-0.5 text-foreground">
                                  {bill ?? "—"}
                                </p>
                              </div>
                              <div>
                                <p className="font-medium text-muted-foreground">
                                  Unit
                                </p>
                                <p className="mt-0.5 text-foreground">
                                  {unit && unit.length > 0 ? unit : "—"}
                                </p>
                              </div>
                            </div>
                            {d.minimumContractPeriod?.trim() ? (
                              <p className="text-xs text-muted-foreground">
                                <span className="font-medium text-foreground/80">
                                  Minimum period:{" "}
                                </span>
                                {d.minimumContractPeriod.trim()}
                              </p>
                            ) : null}
                          </div>
                          {desc ? (
                            <div className="mt-auto shrink-0 space-y-1.5 pt-2">
                              <p
                                className={cn(
                                  "break-words text-xs leading-relaxed text-muted-foreground",
                                  descWantsDetail && "line-clamp-3",
                                )}
                              >
                                {desc}
                              </p>
                              {descWantsDetail ? (
                                <Button
                                  type="button"
                                  variant="link"
                                  className="h-auto shrink-0 self-start p-0 text-xs font-semibold text-primary"
                                  onClick={() => setServiceOfferDetailDialog(d)}
                                >
                                  View detail
                                </Button>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            ) : null}

            <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
              <SectionTitle
                icon={ClipboardList}
                description="Summary of dates, location, and how billing works for this contract."
              >
                Key terms
              </SectionTitle>

              <div className="mt-6 grid gap-8 lg:grid-cols-2">
                <div className="space-y-6">
                  <div className="flex gap-3">
                    <CalendarDays
                      className="mt-0.5 size-5 shrink-0 text-primary"
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1 space-y-3">
                      <DetailRow label="Contract period" value={period} />
                      {agreementDateLabel ? (
                        <DetailRow label="Agreement date" value={agreementDateLabel} />
                      ) : null}
                    </div>
                  </div>

                  {premises.length > 0 ? (
                    <div className="flex gap-3 border-t border-border pt-6 lg:border-t-0 lg:pt-0">
                      <MapPin
                        className="mt-0.5 size-5 shrink-0 text-primary"
                        aria-hidden
                      />
                      <div className="min-w-0 flex-1 space-y-2">
                        <p className="text-xs font-medium text-muted-foreground">
                          Premises
                        </p>
                        <ul className="space-y-1.5 text-sm text-foreground">
                          {premises.map((line) => (
                            <li key={line} className="leading-snug">
                              {line}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="space-y-6 lg:border-l lg:border-border lg:pl-8">
                  <div className="flex gap-3">
                    <Banknote
                      className="mt-0.5 size-5 shrink-0 text-primary"
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1 space-y-4">
                      <div>
                        <DetailRow
                          label={paymentAmountLabel}
                          value={
                            primaryRent ? (
                              <span className="text-base font-semibold tabular-nums text-foreground">
                                {primaryRent}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )
                          }
                        />
                        {!primaryRent && billingCycleHuman ? (
                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground sm:pl-[calc(8.5rem+0.75rem)]">
                            No fixed payment amount is stored for this contract.
                            Amounts may follow your custom billing schedule or
                            invoices from your landlord.
                          </p>
                        ) : null}
                      </div>

                      <DetailRow
                        label="Billing cycle"
                        value={billingCycleHuman ?? "—"}
                      />
                      {cycleNarration ? (
                        <p className="text-xs leading-relaxed text-muted-foreground sm:pl-[calc(8.5rem+0.75rem)]">
                          {cycleNarration}
                        </p>
                      ) : null}

                      {invoiceDueLabel ? (
                        <DetailRow
                          label="Invoice due (typical)"
                          value={invoiceDueLabel}
                        />
                      ) : null}

                      {deposit ? (
                        <DetailRow
                          label="Security deposit"
                          value={
                            <span className="tabular-nums">{deposit}</span>
                          }
                        />
                      ) : null}

                      <DetailRow label="Agreement type" value={agreementType} />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {hasPaymentMilestones ? (
              <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
                <SectionTitle
                  icon={ListOrdered}
                  description="For custom billing, your provider splits the total into these milestones. Percentages are shares of the total contract value (they should add up to 100% per service group)."
                >
                  Payment schedule
                </SectionTitle>
                <ol className="mt-5 space-y-3">
                  {paymentMilestones.map((t, i) => (
                    <li
                      key={t.id ?? `milestone-${i}`}
                      className="flex flex-col gap-1 rounded-xl border border-border/90 bg-muted/10 px-4 py-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
                    >
                      <p className="min-w-0 flex-1 text-sm leading-snug text-foreground">
                        {t.deliverables?.trim()}
                      </p>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                        {formatServiceContractPaymentPercent(t.paymentPercent)}
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}

            {showFormPaymentSection ? (
              <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
                <SectionTitle
                  icon={Banknote}
                  description="Taken from the lease agreement form attached to this contract (if any)."
                >
                  Payment terms
                </SectionTitle>
                <div className="mt-5 space-y-4">
                  {paymentHints.length > 0 ? (
                    <div className="rounded-xl bg-muted/40 px-3 py-3 ring-1 ring-border/80">
                      <p className="text-xs font-medium text-muted-foreground">
                        How to pay
                      </p>
                      <ul className="mt-2 space-y-2 text-sm leading-relaxed text-foreground">
                        {paymentHints.map((line, i) => (
                          <li key={i}>{line}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {utilitiesLine ? (
                    <DetailRow label="Utilities included" value={utilitiesLine} />
                  ) : null}
                  {latePaymentLine ? (
                    <DetailRow label="Late payment" value={latePaymentLine} />
                  ) : null}
                </div>
              </section>
            ) : null}

            {showServiceChargesSection ? (
              <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
                <SectionTitle
                  icon={Receipt}
                  description="Recurring or listed charges from your agreement, plus any maintenance fee split configured on the contract."
                >
                  Service charges & fees
                </SectionTitle>
                <div className="mt-5 space-y-4">
                  {serviceChargeRows.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Additional charges
                      </p>
                      <ul className="mt-2 space-y-2">
                        {serviceChargeRows.map((row, idx) => (
                          <li
                            key={`${row.label}-${idx}`}
                            className="flex flex-wrap items-baseline justify-between gap-2 text-sm"
                          >
                            <span className="text-foreground">{row.label}</span>
                            <span className="font-medium tabular-nums text-foreground">
                              {row.amountLabel}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                  {maintenanceFeeLines.length > 0 ? (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">
                        Maintenance request fees
                      </p>
                      <ul className="mt-2 space-y-2 text-sm text-foreground">
                        {maintenanceFeeLines.map((line, i) => (
                          <li key={i} className="leading-snug">
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </section>
            ) : null}

            {contract.additionalFormValues != null &&
            contract.additionalFormValues.length > 0 ? (
              <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
                <SectionTitle
                  icon={FileText}
                  description="Information your provider asked for beyond the main agreement (letters, acknowledgements, or formatted notes)."
                >
                  Additional details
                </SectionTitle>
                <ul className="mt-6 space-y-4">
                  {contract.additionalFormValues.map((row, i) => {
                    const label = humanizeAdditionalFormFieldLabel(row.fieldName);
                    const hasContent =
                      row.valueText != null && String(row.valueText).trim().length > 0;
                    return (
                      <li
                        key={row.id ?? `${row.fieldName ?? "field"}-${i}`}
                        className="rounded-xl border border-border/90 bg-muted/10 p-4"
                      >
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {label}
                        </p>
                        <div className="mt-3 min-w-0 text-sm text-foreground">
                          {hasContent ? (
                            <RichTextAnswerDisplay
                              content={row.valueText}
                              mode="auto"
                              className="prose prose-sm dark:prose-invert max-w-none"
                            />
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ) : null}

            <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
              <SectionTitle
                icon={RefreshCw}
                description="Renewal rules and how much notice is required to end the agreement."
              >
                Renewal & notice
              </SectionTitle>
              <div className="mt-5 space-y-3">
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
              <section className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-7">
                <SectionTitle
                  icon={Wrench}
                  description="Submit repair or inspection requests tied to this leased space."
                >
                  Maintenance
                </SectionTitle>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <Button asChild className="gap-2 shadow-sm">
                    <Link
                      to={appHref(`leases/${String(contract.id)}/maintenance`)}
                    >
                      View maintenance requests
                    </Link>
                  </Button>
                  <Button variant="outline" asChild className="gap-2">
                    <Link
                      to={appHref(`leases/${String(contract.id)}/maintenance/new`)}
                    >
                      New maintenance request
                    </Link>
                  </Button>
                </div>
              </section>
            ) : null}

            <Dialog
              open={serviceOfferDetailDialog != null}
              onOpenChange={(open) => {
                if (!open) setServiceOfferDetailDialog(null);
              }}
            >
              <DialogContent className="flex max-h-[min(90vh,560px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
                <DialogHeader className="shrink-0 space-y-1 border-b border-border px-6 pb-4 pt-6 text-left">
                  <DialogTitle className="pr-8 text-left text-base leading-snug">
                    {serviceOfferDetailDialog?.serviceName?.trim() || "Service"}
                  </DialogTitle>
                  <DialogDescription className="font-mono text-xs text-muted-foreground">
                    {serviceOfferDetailDialog?.serviceCode?.trim() || "—"}
                  </DialogDescription>
                </DialogHeader>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
                  {serviceOfferDetailDialog ? (
                    <>
                      <DetailRow
                        label="List price"
                        value={
                          <span className="font-semibold tabular-nums">
                            {THB_FORMAT.format(
                              Number(serviceOfferDetailDialog.standardPriceThb) || 0,
                            )}
                          </span>
                        }
                      />
                      <DetailRow
                        label="Billing"
                        value={
                          humanizeCatalogBillingCycle(
                            serviceOfferDetailDialog.billingCycle,
                          ) ?? "—"
                        }
                      />
                      <DetailRow
                        label="Unit"
                        value={
                          serviceOfferDetailDialog.unitOfMeasurement?.trim() ||
                          "—"
                        }
                      />
                      <DetailRow
                        label="Status"
                        value={serviceOfferDetailDialog.status ?? "—"}
                      />
                      {serviceOfferDetailDialog.minimumContractPeriod?.trim() ? (
                        <DetailRow
                          label="Minimum period"
                          value={serviceOfferDetailDialog.minimumContractPeriod.trim()}
                        />
                      ) : null}
                      <div className="border-t border-border pt-3">
                        <p className="text-xs font-medium text-muted-foreground">
                          Description
                        </p>
                        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                          {serviceOfferDetailDialog.description?.trim() || "—"}
                        </p>
                      </div>
                    </>
                  ) : null}
                </div>
              </DialogContent>
            </Dialog>
          </div>
        ) : null}
      </div>
    </div>
  );
}

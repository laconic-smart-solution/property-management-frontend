import { getAccessToken, readSessionFromCookies } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import { DocumentManager } from "@repo/document-manager";
import { Button, ConfirmAlertModal, ErrorState } from "@repo/ui";
import { Pencil, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { PageHeader } from "@service-offer/components/PageHeader";
import { COMPANY_SERVICES_MODULE_LABEL } from "@service-offer/lib/company-services-label";
import { useSvoDeleteServiceOffer, useSvoServiceOffer } from "@service-offer/shared/queries/svo-service-offer.query";
import { SVO_BILLING_CYCLE_LABEL } from "@service-offer/shared/lib/svo-billing-labels";
import {
  SVO_CHARGE_TYPE_LABEL,
  SVO_PRICING_TYPE_LABEL,
  formatChargePaymentTiming,
} from "@service-offer/features/service-offer/lib/svo-charge-labels";

const PAYMENT_LABEL: Record<string, string> = {
  FULL: "Full Payment",
  SPLIT_70_30: "70-30",
  SPLIT_50_50: "50-50",
  CUSTOM: "Custom Split",
};

function formatThb(n: number): string {
  try {
    return new Intl.NumberFormat("th-TH", { maximumFractionDigits: 0 }).format(n);
  } catch {
    return String(n);
  }
}

function parseServiceOfferId(param: string | undefined): number | undefined {
  if (param == null || param === "") return undefined;
  const n = Number(param);
  if (!Number.isFinite(n) || n < 1) return undefined;
  return n;
}

export function ServiceOfferDetailPage() {
  const navigate = useNavigate();
  const { serviceId: serviceIdParam } = useParams<{ serviceId: string }>();
  const numericId = parseServiceOfferId(serviceIdParam);
  const serviceId = numericId != null ? String(numericId) : undefined;

  const { data: service, isLoading, isError, refetch } = useSvoServiceOffer(serviceId);
  const deleteMut = useSvoDeleteServiceOffer();
  const [pendingDelete, setPendingDelete] = useState(false);

  const documentUploadedBy = useMemo(() => {
    const u = readSessionFromCookies()?.user;
    return u?.name?.trim() || u?.email?.trim() || "";
  }, []);

  if (numericId === undefined) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <ErrorState
          variant="muted"
          title="Invalid service id"
          description="Check the URL or return to the service list."
        >
          <Link
            to="/service-offer"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to services
          </Link>
        </ErrorState>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl p-4 sm:p-6">
        <p className="text-sm text-muted-foreground">Loading service…</p>
      </div>
    );
  }

  if (isError || !service) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 p-4 sm:p-6">
        <ErrorState
          title="Could not load service"
          description="It may have been removed or the link is outdated."
          onRetry={() => void refetch()}
        >
          <Link
            to="/service-offer"
            className="text-sm font-medium text-primary hover:underline"
          >
            Back to services
          </Link>
        </ErrorState>
      </div>
    );
  }

  const active = service.status === "ACTIVE";
  const charges = service.charges ?? [];
  const fixedSubtotal = charges.reduce((sum, c) => {
    if (c.pricingType !== "FIXED") return sum;
    const amt = Number(c.amount);
    return sum + (Number.isFinite(amt) ? amt : 0);
  }, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 pb-10 sm:p-6 lg:p-8">
      <PageHeader
        breadcrumbs={[
          { label: COMPANY_SERVICES_MODULE_LABEL, to: "/service-offer" },
          { label: service.serviceName },
        ]}
        title={
          <span className="inline-flex flex-wrap items-center gap-3">
            {service.serviceName}
            <span
              className={
                active
                  ? "inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-900"
                  : "inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
              }
            >
              {service.status}
            </span>
          </span>
        }
        description={
          <span className="font-mono text-xs text-muted-foreground">{service.serviceCode}</span>
        }
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              className="gap-2"
              onClick={() => navigate("edit", { relative: "path" })}
            >
              <Pencil className="size-4" />
              Edit
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="gap-2"
              onClick={() => setPendingDelete(true)}
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </>
        }
      />

      <div className="space-y-6">
        <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-foreground">Service info</h3>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Name</dt>
              <dd className="text-sm font-medium text-foreground">{service.serviceName}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Code</dt>
              <dd className="font-mono text-sm font-medium text-foreground">{service.serviceCode}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                Standard price (THB)
              </dt>
              <dd className="text-sm font-medium tabular-nums text-foreground">
                ฿{formatThb(service.standardPriceThb)}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Billing</dt>
              <dd className="text-sm font-medium text-foreground">
                {SVO_BILLING_CYCLE_LABEL[service.billingCycle] ?? service.billingCycle}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Payment</dt>
              <dd className="text-sm font-medium text-foreground">
                {PAYMENT_LABEL[service.paymentStructure] ?? service.paymentStructure}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Unit</dt>
              <dd className="text-sm font-medium text-foreground">{service.unitOfMeasurement}</dd>
            </div>
            {charges.length > 0 ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">Default service charges</dt>
                <dd className="mt-1 overflow-x-auto">
                  <table className="w-full min-w-[320px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="py-2 pe-3 font-medium">Name</th>
                        <th className="py-2 pe-3 font-medium">Type</th>
                        <th className="py-2 pe-3 font-medium">Amount (THB)</th>
                        <th className="py-2 pe-3 font-medium">Pricing</th>
                        <th className="py-2 pe-3 font-medium">When due</th>
                        <th className="py-2 font-medium">Flags</th>
                      </tr>
                    </thead>
                    <tbody>
                      {charges.map((c, i) => (
                        <tr key={c.id ?? i} className="border-b border-border/80">
                          <td className="py-2 pe-3 text-foreground">{c.chargeName}</td>
                          <td className="py-2 pe-3 text-muted-foreground">
                            {SVO_CHARGE_TYPE_LABEL[c.chargeType] ?? c.chargeType}
                          </td>
                          <td className="py-2 pe-3 tabular-nums">฿{formatThb(c.amount)}</td>
                          <td className="py-2 pe-3 text-muted-foreground">
                            {SVO_PRICING_TYPE_LABEL[c.pricingType] ?? c.pricingType}
                          </td>
                          <td className="py-2 pe-3 text-muted-foreground">
                            {formatChargePaymentTiming(c.paymentTiming, c.paymentTimingNote)}
                          </td>
                          <td className="py-2 text-xs text-muted-foreground">
                            {[
                              c.taxable ? "Taxable" : "Non-taxable",
                              c.optional ? "Optional" : null,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {charges.some((c) => c.pricingType === "FIXED") ? (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Indicative subtotal (fixed amounts):{" "}
                      <span className="font-medium tabular-nums text-foreground">
                        ฿{formatThb(fixedSubtotal)}
                      </span>
                      . Standard price (฿{formatThb(service.standardPriceThb)}) is set separately.
                    </p>
                  ) : null}
                </dd>
              </div>
            ) : null}
            {service.billingCycle === "CUSTOM" &&
            service.defaultPaymentTerms &&
            service.defaultPaymentTerms.length > 0 ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Default payment milestones
                </dt>
                <dd className="mt-1 overflow-x-auto">
                  <table className="w-full min-w-[280px] border-collapse text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs text-muted-foreground">
                        <th className="py-2 pe-3 font-medium">#</th>
                        <th className="py-2 pe-3 font-medium">Deliverables</th>
                        <th className="py-2 font-medium">Payment amount %</th>
                      </tr>
                    </thead>
                    <tbody>
                      {service.defaultPaymentTerms.map((t, i) => (
                        <tr key={t.id ?? i} className="border-b border-border/80">
                          <td className="py-2 pe-3 tabular-nums text-muted-foreground">{i + 1}</td>
                          <td className="py-2 pe-3 align-top text-foreground">{t.deliverables}</td>
                          <td className="py-2 tabular-nums">{t.paymentPercent}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </dd>
              </div>
            ) : null}
            {service.paymentStructure === "CUSTOM" && service.customSplitNotes.trim() ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Custom split notes
                </dt>
                <dd className="text-sm text-foreground">{service.customSplitNotes}</dd>
              </div>
            ) : null}
            {service.minimumContractPeriod.trim() ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Minimum contract period
                </dt>
                <dd className="text-sm text-foreground">{service.minimumContractPeriod}</dd>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <dt className="text-xs uppercase tracking-wide text-muted-foreground">Description</dt>
              <dd className="text-sm text-foreground">{service.description}</dd>
            </div>
            {service.internalNotes.trim() ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted-foreground">
                  Internal notes
                </dt>
                <dd className="text-sm text-muted-foreground">{service.internalNotes}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="rounded-lg border border-border bg-card p-5 shadow-sm">
          <DocumentManager
            entityType="SERVICE_OFFER"
            entityId={numericId}
            title="Service documents"
            uploadedBy={documentUploadedBy}
            prtyApiOrigin={appEnv.prtyApiOrigin}
            getAccessToken={() => getAccessToken() ?? undefined}
            paginationPageParam="svoDocPage"
            paginationPageSizeParam="svoDocPageSize"
          />
        </div>
      </div>

      <ConfirmAlertModal
        open={pendingDelete}
        onOpenChange={setPendingDelete}
        title="Delete this service?"
        description={`“${service.serviceName}” will be soft-deleted in the system.`}
        destructive
        confirmLabel="Delete"
        pending={deleteMut.isPending}
        onConfirm={async () => {
          await deleteMut.mutateAsync(service.id);
          void navigate("/service-offer", { replace: true });
        }}
      />
    </div>
  );
}

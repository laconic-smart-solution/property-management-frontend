import {
  SVO_CHARGE_TYPE_LABEL,
  SVO_PRICING_TYPE_LABEL,
  formatChargePaymentTiming,
} from "@service-offer/features/service-offer/lib/svo-charge-labels";
import { SVO_BILLING_CYCLE_LABEL } from "@service-offer/shared/lib/svo-billing-labels";
import type { SvoServiceOffer } from "@service-offer/shared/types/svo-api.types";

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

/** Read-only service fields — used by detail page and list view dialog. */
export function ServiceOfferDetailContent({ service }: { service: SvoServiceOffer }) {
  const charges = service.charges ?? [];
  const fixedSubtotal = charges.reduce((sum, c) => {
    if (c.pricingType !== "FIXED") return sum;
    const amt = Number(c.amount);
    return sum + (Number.isFinite(amt) ? amt : 0);
  }, 0);

  return (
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
            <dt className="text-xs uppercase tracking-wide text-muted-foreground">
              Default service charges
            </dt>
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
                        {[c.taxable ? "Taxable" : "Non-taxable", c.optional ? "Optional" : null]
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
  );
}

import type {
  CustLeaseFormDataPayload,
  LeaseAgreementTypeDto,
  LeaseContractStatusDto,
  TnntLeaseContractDto,
} from "@customer-app/shared/types/cust-lease-api.types";
import { formatPaymentMethodsLine } from "@repo/lease-pdf";
import {
  formatPropertyUnitListTitle,
  formatPropertyUnitLocationLine,
  formatServiceListTitle,
  resolveServiceOfferNames,
  type PropertyUnitListHint,
} from "./contract-list-labels";

export function parseLeaseFormDataJson(
  raw?: string | null,
): CustLeaseFormDataPayload | null {
  if (raw == null || !String(raw).trim()) return null;
  try {
    return JSON.parse(String(raw)) as CustLeaseFormDataPayload;
  } catch {
    return null;
  }
}

export function leaseFormDataForContract(contract: TnntLeaseContractDto): CustLeaseFormDataPayload | null {
  return parseLeaseFormDataJson(contract.formDataJson);
}

/**
 * Ordered SVO offer ids: `serviceIds` when non-empty, else legacy `serviceId`.
 * Matches admin contract detail “bundled offers” resolution.
 */
export function contractBundledServiceOfferIds(contract: TnntLeaseContractDto): number[] {
  const fromMulti = Array.isArray(contract.serviceIds)
    ? contract.serviceIds.filter(
        (id): id is number =>
          typeof id === "number" && Number.isFinite(id) && id > 0,
      )
    : [];
  if (fromMulti.length > 0) return fromMulti;
  const legacy = contract.serviceId;
  if (legacy != null && Number.isFinite(legacy) && legacy > 0) return [legacy];
  return [];
}

/** Linked property unit id when the contract scope is a unit (or legacy unitId on form). */
export function contractLinkedUnitId(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): number | null {
  const entityType = contract.entityType?.trim().toUpperCase();
  const entityId = contract.entityId ?? contract.unitId ?? form?.premises?.unitId;
  if (typeof entityId !== "number" || !Number.isFinite(entityId) || entityId <= 0) {
    return null;
  }
  if (entityType === "UNIT" || entityType == null || entityType === "") {
    return entityId;
  }
  return null;
}

export type LeaseListLabelOptions = {
  serviceNameById?: Readonly<Record<number, string | undefined>>;
  unit?: PropertyUnitListHint | null;
};

function formatDate(iso?: string): string | undefined {
  if (!iso?.trim()) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Customer-facing formatted date from an ISO string (or null if missing/invalid). */
export function leaseIsoDateLabel(iso?: string | null): string | null {
  const s = formatDate(iso ?? undefined);
  return s ?? null;
}

/** Rent payment timing / methods from embedded lease form (when present). */
export function leasePaymentHintLines(form: CustLeaseFormDataPayload | null): string[] {
  if (!form?.rent) return [];
  const hints: string[] = [];
  const day = form.rent.paymentDueDay;
  if (day != null && Number.isFinite(day) && day > 0) {
    hints.push(`Rent is typically due on day ${day} of each billing period.`);
  }
  const methodsLine = formatPaymentMethodsLine(form.rent.paymentMethods);
  if (methodsLine !== "—") {
    hints.push(`Payment methods: ${methodsLine}`);
  }
  const bank = form.rent.bankDetails?.trim();
  if (bank) hints.push(bank);
  return hints;
}

export function leaseContractPeriodLabel(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): string {
  const a =
    formatDate(contract.contractStartDate) ??
    formatDate(contract.leaseStartDate) ??
    formatDate(form?.leaseStart);
  const b =
    formatDate(contract.contractEndDate) ??
    formatDate(contract.leaseEndDate) ??
    formatDate(form?.leaseEnd);
  if (a && b) return `${a} — ${b}`;
  if (a) return `${a} —`;
  if (b) return `— ${b}`;
  return "Dates not set";
}

export function leaseContractRentLabel(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): string {
  const primary = leaseContractPrimaryRentLine(contract, form);
  if (primary) return primary;
  const cycle = humanizeBillingCycle(contract.billingCycle);
  if (cycle) return cycle;
  return "Billing not specified";
}

function billingAmountPeriodSuffix(raw?: string | null): string {
  const u = raw?.trim().toUpperCase().replace(/\s+/g, "_");
  switch (u) {
    case "MONTHLY":
      return " / month";
    case "QUARTERLY":
      return " / quarter";
    case "SEMI_ANNUALLY":
      return " / half-year";
    case "ANNUALLY":
      return " / year";
    case "CUSTOM":
      return " (per payment milestone)";
    default:
      return "";
  }
}

export function leaseContractUsesAgreedPaymentAmount(contract: TnntLeaseContractDto): boolean {
  const n = Number(contract.agreedPaymentAmountThb);
  return Number.isFinite(n) && n > 0;
}

/** Customer-facing label for the main payment line in Key terms. */
export function leaseContractPaymentAmountLabel(contract: TnntLeaseContractDto): string {
  return leaseContractUsesAgreedPaymentAmount(contract)
    ? "Agreed payment amount"
    : "Rent amount";
}

/** Monetary rent / agreed payment only (no billing-cycle fallback). */
export function leaseContractPrimaryRentLine(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): string | null {
  const currency = contract.currencyCode ?? form?.rent.currency ?? "THB";
  const agreed = contract.agreedPaymentAmountThb;
  if (agreed != null && Number(agreed) > 0) {
    return `${formatMoney(Number(agreed), currency)}${billingAmountPeriodSuffix(contract.billingCycle)}`;
  }
  const fromDto = contract.monthlyRent;
  if (fromDto != null && Number.isFinite(fromDto)) {
    return `${formatMoney(fromDto, currency)} / month`;
  }
  const amt = form?.rent.amount;
  if (amt != null && Number.isFinite(amt)) {
    return `${formatMoney(amt, currency)} / month`;
  }
  return null;
}

/** Readable billing cadence for service contracts (OpenAPI enum strings). */
export function humanizeBillingCycle(raw?: string | null): string | null {
  if (!raw?.trim()) return null;
  const u = raw.trim().toUpperCase().replace(/\s+/g, "_");
  const map: Record<string, string> = {
    MONTHLY: "Monthly",
    QUARTERLY: "Quarterly",
    SEMI_ANNUALLY: "Semi-annual",
    ANNUALLY: "Annual",
    CUSTOM: "Custom",
  };
  if (map[u]) return map[u];
  return raw
    .trim()
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Human label for Lily SVO catalog {@code billingCycle} strings (e.g. ONE_TIME, ANNUAL). */
export function humanizeCatalogBillingCycle(raw?: string | null): string | null {
  if (!raw?.trim()) return null;
  const u = raw.trim().toUpperCase().replace(/\s+/g, "_");
  const map: Record<string, string> = {
    ONE_TIME: "One-time",
    MONTHLY: "Monthly",
    QUARTERLY: "Quarterly",
    SEMI_ANNUALLY: "Semi-annual",
    ANNUALLY: "Annual",
    ANNUAL: "Annual",
    CUSTOM: "Custom",
  };
  if (map[u]) return map[u];
  return humanizeBillingCycle(raw);
}

/** Short explanation of what the contract billing cadence means for customers. */
export function billingCycleNarration(
  rawCycle?: string | null,
  opts?: { hasCustomPaymentTerms?: boolean },
): string | null {
  const u = rawCycle?.trim().toUpperCase().replace(/\s+/g, "_");
  if (!u) return null;
  switch (u) {
    case "CUSTOM":
      return opts?.hasCustomPaymentTerms
        ? "Your total contract value is split into the payment milestones below. Each row describes what is due and what share of the total it represents."
        : "This contract does not use a simple repeating monthly or quarterly bill. Amounts and dates follow the milestones in your agreement, invoices, or messages from your landlord.";
    case "MONTHLY":
      return "The same billing pattern repeats every month unless your contract states otherwise.";
    case "QUARTERLY":
      return "Charges repeat roughly every three months.";
    case "SEMI_ANNUALLY":
      return "Charges repeat twice per year.";
    case "ANNUALLY":
      return "Charges repeat once per year.";
    default:
      return null;
  }
}

/** Formats API payment milestone percent (0–100 scale). */
export function formatServiceContractPaymentPercent(p: unknown): string {
  if (p == null) return "—";
  const n = typeof p === "number" ? p : Number(p);
  if (!Number.isFinite(n)) return "—";
  const rounded = Math.round(n * 100) / 100;
  return `${Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2)}%`;
}

/** Turns `field_1`, `snake_case` into a short title for customer-facing labels. */
export function humanizeAdditionalFormFieldLabel(fieldName?: string | null): string {
  const t = fieldName?.trim();
  if (!t) return "Additional information";
  if (/^field[_-]?\d+$/i.test(t)) {
    const n = t.replace(/\D/g, "") || "1";
    return `Additional detail ${n}`;
  }
  if (t.includes("_") || t.includes("-")) {
    return t
      .replace(/[_-]+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return t;
}

function formatMoney(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency.length === 3 ? currency : "THB",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

export function leaseFormLatePaymentLine(form: CustLeaseFormDataPayload | null): string | null {
  const lp = form?.latePayment;
  if (!lp) return null;
  const grace = Number(lp.gracePeriodDays);
  const feeVal = Number(lp.feeValue);
  const hasGrace = Number.isFinite(grace) && grace > 0;
  const hasFee = Number.isFinite(feeVal) && feeVal > 0;
  if (!hasGrace && !hasFee) return null;
  const currency = form.rent?.currency ?? "THB";
  let feeStr = "";
  if (hasFee) {
    feeStr =
      lp.feeType === "PERCENTAGE"
        ? `${feeVal}% of amount due`
        : `${formatMoney(feeVal, currency)} (fixed)`;
  }
  if (hasGrace && hasFee) {
    return `Late payment: ${grace}-day grace period, then ${feeStr}.`;
  }
  if (hasGrace) return `Late payment: ${grace}-day grace period before late fees apply.`;
  return `Late payment fee: ${feeStr}.`;
}

export function leaseFormUtilitiesLine(form: CustLeaseFormDataPayload | null): string | null {
  const list = form?.utilitiesIncluded?.map((u) => u?.trim()).filter(Boolean) as string[];
  if (!list?.length) return null;
  return list.join(", ");
}

export type LeaseFormChargeRow = { label: string; amountLabel: string };

export function leaseFormServiceChargeRows(form: CustLeaseFormDataPayload | null): LeaseFormChargeRow[] {
  if (!form?.additionalCharges?.length) return [];
  const currency = form.rent?.currency ?? "THB";
  return form.additionalCharges
    .filter((c) => c?.label?.trim() && c.amount != null && Number.isFinite(Number(c.amount)))
    .map((c) => ({
      label: String(c.label).trim(),
      amountLabel: formatMoney(Number(c.amount), currency),
    }));
}

export function leaseMaintenanceFeeSummaryLines(contract: TnntLeaseContractDto): string[] {
  const fees = contract.maintenanceRequestFees;
  if (!fees?.length) return [];
  return fees.map((f) => {
    const name = f.feeTypeName?.trim() || "Maintenance handling fee";
    const bits: string[] = [];
    if (f.customerFeePercentage != null) bits.push(`Your share ${f.customerFeePercentage}%`);
    if (f.ownerFeePercentage != null) bits.push(`Owner share ${f.ownerFeePercentage}%`);
    return bits.length ? `${name} (${bits.join(", ")})` : name;
  });
}

/** True when embedded lease form has payment-related info worth showing beyond API milestones. */
export function leaseFormHasPaymentDetailsSection(form: CustLeaseFormDataPayload | null): boolean {
  if (!form) return false;
  return (
    leasePaymentHintLines(form).length > 0 ||
    leaseFormLatePaymentLine(form) != null ||
    leaseFormUtilitiesLine(form) != null
  );
}

export function leaseDepositLabel(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): string | undefined {
  const currency = contract.currencyCode ?? form?.rent.currency ?? "THB";
  if (contract.securityDeposit != null && Number.isFinite(contract.securityDeposit)) {
    return formatMoney(contract.securityDeposit, currency);
  }
  if (form?.deposit.amount != null && Number.isFinite(form.deposit.amount)) {
    const m = form.deposit.months ? `${form.deposit.months} mo · ` : "";
    return `${m}${formatMoney(form.deposit.amount, currency)}`;
  }
  return undefined;
}

export function leaseContractStatusLabel(status?: LeaseContractStatusDto): string {
  if (!status) return "Agreement";
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "PENDING_SIGNATURE":
      return "Pending signature";
    case "ACTIVE":
      return "Active";
    case "EXPIRED":
      return "Expired";
    case "TERMINATED":
      return "Terminated";
    default:
      return status ?? "Unknown";
  }
}

export function leaseContractStatusBadgeClass(status?: LeaseContractStatusDto): string {
  if (!status)
    return "bg-muted/80 text-muted-foreground ring-1 ring-border";
  switch (status) {
    case "ACTIVE":
      return "bg-success-soft text-success ring-1 ring-success/25";
    case "PENDING_SIGNATURE":
      return "bg-warning-soft text-warning ring-1 ring-warning/25";
    case "DRAFT":
      return "bg-muted text-muted-foreground ring-1 ring-border";
    case "EXPIRED":
    case "TERMINATED":
      return "bg-destructive/10 text-destructive ring-1 ring-destructive/20";
    default:
      return "bg-muted text-muted-foreground";
  }
}

/** Primary line for list cards: service name(s), contract number, or neutral fallback. */
export function leaseListTitle(
  contract: TnntLeaseContractDto,
  options?: LeaseListLabelOptions,
): string {
  const contractNumber = contract.contractNumber?.trim();
  if (contractNumber) return contractNumber;

  const serviceNames = resolveServiceOfferNames(
    contractBundledServiceOfferIds(contract),
    options?.serviceNameById ?? {},
  );
  const fromServices = formatServiceListTitle(serviceNames);
  if (fromServices) return fromServices;

  const unitTitle = formatPropertyUnitListTitle(options?.unit);
  if (unitTitle) return unitTitle;

  return "Service agreement";
}

/** Secondary line: location, billing, and use — never raw internal ids. */
export function leaseListSubtitle(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
  options?: LeaseListLabelOptions,
): string {
  const parts: string[] = [];

  const unitLocation = formatPropertyUnitLocationLine(options?.unit);
  if (unitLocation) {
    parts.push(unitLocation);
  } else {
    const unitTitle = formatPropertyUnitListTitle(options?.unit);
    if (unitTitle) parts.push(unitTitle);
  }

  const cycle = humanizeBillingCycle(contract.billingCycle);
  if (cycle) parts.push(cycle);

  if (contract.renew === true) parts.push("Renewable");
  else if (contract.renew === false) parts.push("Non-renewable");

  const purpose = form?.premises?.usePurpose;
  if (purpose) {
    parts.push(purpose === "COMMERCIAL" ? "Commercial use" : "Residential use");
  }

  return parts.length > 0 ? parts.join(" · ") : "Service agreement";
}

export function premisesLines(form: CustLeaseFormDataPayload | null): string[] {
  if (!form?.premises) return [];
  const p = form.premises;
  const lines: string[] = [];
  if (p.projectId != null) lines.push(`Project #${p.projectId}`);
  if (p.buildingId != null) lines.push(`Building #${p.buildingId}`);
  if (p.floorId != null) lines.push(`Floor #${p.floorId}`);
  if (p.unitId != null) lines.push(`Unit #${p.unitId}`);
  if (form.premises.usePurpose) {
    lines.push(
      form.premises.usePurpose === "COMMERCIAL"
        ? `Use: Commercial${form.premises.commercialUseDetails ? ` — ${form.premises.commercialUseDetails}` : ""}`
        : "Use: Residential",
    );
  }
  if (form.premises.furnishingStatus) {
    lines.push(`Furnishing: ${form.premises.furnishingStatus}`);
  }
  if (form.premises.includedItems?.trim()) {
    lines.push(`Included: ${form.premises.includedItems.trim()}`);
  }
  return lines;
}

export function leaseAgreementTypeLabel(t?: LeaseAgreementTypeDto): string {
  if (t === "COMMERCIAL") return "Commercial";
  if (t === "RESIDENTIAL") return "Residential";
  return "—";
}

/** Single-line label for maintenance tickets / breadcrumbs. */
export function leaseMaintenanceContextLabel(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): string {
  const title = leaseListTitle(contract);
  const sub = leaseListSubtitle(contract, form);
  return `${title} · ${sub}`;
}

/** Lease contract must reference a property entity (`entityType` + `entityId`) for maintenance tickets. */
export function leaseContractHasMaintenanceEntity(
  contract: TnntLeaseContractDto | null | undefined,
): boolean {
  const et = contract?.entityType?.trim();
  const eid = contract?.entityId;
  return Boolean(et) && typeof eid === "number" && Number.isFinite(eid) && eid > 0;
}

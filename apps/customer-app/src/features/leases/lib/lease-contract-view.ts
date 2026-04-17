import type {
  CustLeaseFormDataPayload,
  LeaseAgreementTypeDto,
  LeaseContractStatusDto,
  TnntLeaseContractDto,
} from "@customer-app/shared/types/cust-lease-api.types";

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

export function leaseContractPeriodLabel(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): string {
  const a = formatDate(contract.leaseStartDate) ?? formatDate(form?.leaseStart);
  const b = formatDate(contract.leaseEndDate) ?? formatDate(form?.leaseEnd);
  if (a && b) return `${a} — ${b}`;
  if (a) return `${a} —`;
  if (b) return `— ${b}`;
  return "Dates not set";
}

export function leaseContractRentLabel(
  contract: TnntLeaseContractDto,
  form: CustLeaseFormDataPayload | null,
): string {
  const currency = contract.currencyCode ?? form?.rent.currency ?? "THB";
  const fromDto = contract.monthlyRent;
  if (fromDto != null && Number.isFinite(fromDto)) {
    return `${formatMoney(fromDto, currency)} / month`;
  }
  const amt = form?.rent.amount;
  if (amt != null && Number.isFinite(amt)) {
    return `${formatMoney(amt, currency)} / month`;
  }
  return "Rent not specified";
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
  switch (status) {
    case "ACTIVE":
      return "bg-teal-50 text-teal-950 ring-1 ring-teal-200";
    case "PENDING_SIGNATURE":
      return "bg-amber-50 text-amber-950 ring-1 ring-amber-200";
    case "DRAFT":
      return "bg-muted text-muted-foreground ring-1 ring-border";
    case "EXPIRED":
    case "TERMINATED":
      return "bg-red-50 text-red-950 ring-1 ring-red-200";
    default:
      return "bg-muted text-muted-foreground";
  }
}

/** Primary line for list cards: contract number or fallback id. */
export function leaseListTitle(contract: TnntLeaseContractDto): string {
  const n = contract.contractNumber?.trim();
  if (n) return n;
  if (contract.id != null) return `Contract #${contract.id}`;
  return "Lease contract";
}

/** Secondary line: tenant + premises hint. */
export function leaseListSubtitle(contract: TnntLeaseContractDto, form: CustLeaseFormDataPayload | null): string {
  const tenant = form?.tenant?.name?.trim();
  const parts: string[] = [];
  if (tenant) parts.push(tenant);
  const unit = contract.unitId ?? form?.premises?.unitId;
  if (unit != null) parts.push(`Unit #${unit}`);
  const purpose = form?.premises?.usePurpose;
  if (purpose) parts.push(purpose === "COMMERCIAL" ? "Commercial" : "Residential");
  return parts.length > 0 ? parts.join(" · ") : "View details for full terms";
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

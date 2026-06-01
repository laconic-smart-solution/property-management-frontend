import type { CustRentalContractDto } from "@customer-app/shared/types/cust-rental-api.types";
import {
  formatPropertyUnitListTitle,
  formatPropertyUnitLocationLine,
  type PropertyUnitListHint,
} from "./contract-list-labels";

function formatDate(iso?: string | null): string | undefined {
  if (!iso?.trim()) return undefined;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatMoney(amount: number, currency = "THB"): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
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
    default:
      return "";
  }
}

export function humanizeRentalBillingCycle(raw?: string | null): string {
  if (!raw?.trim()) return "";
  return raw
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (x) => x.toUpperCase());
}

export type RentalContractLifecycleStatus = "UPCOMING" | "ACTIVE" | "EXPIRED";

export function rentalContractLifecycleStatus(
  contract: CustRentalContractDto,
  now = new Date(),
): RentalContractLifecycleStatus {
  const start = contract.contractStartDate ? new Date(contract.contractStartDate) : null;
  const end = contract.contractEndDate ? new Date(contract.contractEndDate) : null;
  if (start && !Number.isNaN(start.getTime()) && start > now) {
    return "UPCOMING";
  }
  if (end && !Number.isNaN(end.getTime()) && end < now) {
    return "EXPIRED";
  }
  return "ACTIVE";
}

export function rentalContractStatusLabel(status: RentalContractLifecycleStatus): string {
  switch (status) {
    case "UPCOMING":
      return "Upcoming";
    case "ACTIVE":
      return "Active";
    case "EXPIRED":
      return "Expired";
  }
}

export function rentalContractStatusBadgeClass(status: RentalContractLifecycleStatus): string {
  switch (status) {
    case "UPCOMING":
      return "bg-sky-50 text-sky-950 ring-sky-200 dark:bg-sky-950/35 dark:text-sky-100 dark:ring-sky-800/80";
    case "ACTIVE":
      return "bg-emerald-50 text-emerald-950 ring-emerald-200 dark:bg-emerald-950/35 dark:text-emerald-100 dark:ring-emerald-800/80";
    case "EXPIRED":
      return "bg-muted text-muted-foreground ring-border";
  }
}

export function rentalContractPeriodLabel(contract: CustRentalContractDto): string {
  const a = formatDate(contract.contractStartDate);
  const b = formatDate(contract.contractEndDate);
  if (a && b) return `${a} — ${b}`;
  if (a) return `${a} —`;
  if (b) return `— ${b}`;
  return "Dates not set";
}

export function rentalContractRentLabel(contract: CustRentalContractDto): string {
  const agreed = contract.agreedPaymentAmountThb;
  if (agreed != null && Number(agreed) > 0) {
    return `${formatMoney(Number(agreed))}${billingAmountPeriodSuffix(contract.billingCycle)}`;
  }
  const cycle = humanizeRentalBillingCycle(contract.billingCycle);
  if (cycle) return cycle;
  return "Billing not specified";
}

export function rentalContractLinkedUnitId(contract: CustRentalContractDto): number | null {
  if (
    contract.entityType?.trim().toUpperCase() === "UNIT" &&
    contract.entityId != null &&
    contract.entityId > 0
  ) {
    return contract.entityId;
  }
  return null;
}

export type RentalListLabelOptions = {
  unit?: PropertyUnitListHint | null;
};

export function rentalContractListTitle(
  contract: CustRentalContractDto,
  options?: RentalListLabelOptions,
): string {
  const unitTitle = formatPropertyUnitListTitle(options?.unit);
  if (unitTitle) return unitTitle;
  return "Rental agreement";
}

export function rentalContractListSubtitle(
  contract: CustRentalContractDto,
  options?: RentalListLabelOptions,
): string {
  const parts: string[] = [];

  const location = formatPropertyUnitLocationLine(options?.unit);
  if (location) parts.push(location);

  const cycle = humanizeRentalBillingCycle(contract.billingCycle);
  if (cycle) parts.push(cycle);

  parts.push(contract.renew ? "Renewable" : "Non-renewable");

  return parts.join(" · ");
}

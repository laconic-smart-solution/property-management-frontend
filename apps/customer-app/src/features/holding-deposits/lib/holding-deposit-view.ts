import type {
  CustomerHoldingDepositAgreement,
  CustomerHoldingDepositStatus,
} from "@customer-app/shared/types/customer-holding-deposit.types";

export function holdingDepositStatusLabel(
  status: CustomerHoldingDepositStatus | string | null | undefined,
): string {
  switch (status) {
    case "ACTIVE":
      return "On hold";
    case "SIGNED":
      return "Signed";
    case "FORFEITED":
      return "Forfeited";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status ? String(status).replace(/_/g, " ") : "—";
  }
}

export function holdingDepositStatusBadgeClass(
  status: CustomerHoldingDepositStatus | string | null | undefined,
): string {
  switch (status) {
    case "ACTIVE":
      return "bg-sky-50 text-sky-900 ring-sky-200/80 dark:bg-sky-950/40 dark:text-sky-100 dark:ring-sky-800/60";
    case "SIGNED":
      return "bg-emerald-50 text-emerald-900 ring-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-800/60";
    case "FORFEITED":
      return "bg-red-50 text-red-900 ring-red-200/80 dark:bg-red-950/40 dark:text-red-100 dark:ring-red-800/60";
    case "CANCELLED":
      return "bg-muted text-muted-foreground ring-border";
    default:
      return "bg-muted text-muted-foreground ring-border";
  }
}

export function holdingDepositUnitTitle(row: CustomerHoldingDepositAgreement): string {
  const unit = row.unitName?.trim();
  if (unit) return unit;
  const parts = [row.buildingName, row.floorName].filter(Boolean);
  if (parts.length > 0) return parts.join(" · ");
  return row.projectName?.trim() || "Unit hold";
}

export function holdingDepositLocationSubtitle(
  row: CustomerHoldingDepositAgreement,
): string {
  const parts = [row.projectName, row.buildingName, row.floorName].filter(
    (p) => p != null && String(p).trim() !== "",
  );
  return parts.length > 0 ? parts.join(" · ") : "Property hold agreement";
}

export function formatHoldingDepositDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatBaht(amount: number | null | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";
  return `฿${amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

export function daysUntilHoldEnd(holdEndDate: string | null | undefined): number | null {
  if (!holdEndDate) return null;
  const end = new Date(holdEndDate.includes("T") ? holdEndDate : `${holdEndDate}T23:59:59`);
  if (Number.isNaN(end.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);
  return Math.ceil((end.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function canCustomerExtend(row: CustomerHoldingDepositAgreement): boolean {
  if (row.status !== "ACTIVE") return false;
  const maxExt = row.maxExtensions ?? 2;
  const used = row.extensions?.length ?? 0;
  return used < maxExt;
}

export function extensionsRemaining(row: CustomerHoldingDepositAgreement): number {
  const maxExt = row.maxExtensions ?? 2;
  const used = row.extensions?.length ?? 0;
  return Math.max(0, maxExt - used);
}

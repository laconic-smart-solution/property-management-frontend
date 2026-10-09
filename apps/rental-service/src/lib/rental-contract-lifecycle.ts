import type { RentalContractDto } from "@repo/rental-contract";

const EXPIRING_SOON_MS = 30 * 24 * 60 * 60 * 1000;

export type RentalContractLifecycleStatus =
  | "upcoming"
  | "active"
  | "expiring_soon"
  | "expired";

/**
 * `RentalContractDto` has no backend status field — only start/end dates —
 * so lifecycle state is derived client-side. Matches the 30-day "near expiry"
 * threshold already used for document expiry elsewhere in the repo.
 */
export function rentalContractLifecycleStatus(
  contract: Pick<RentalContractDto, "contractStartDate" | "contractEndDate">,
  now: Date = new Date(),
): RentalContractLifecycleStatus {
  const start = contract.contractStartDate ? new Date(contract.contractStartDate) : null;
  const end = contract.contractEndDate ? new Date(contract.contractEndDate) : null;

  if (start && !Number.isNaN(start.getTime()) && start.getTime() > now.getTime()) {
    return "upcoming";
  }
  if (end && !Number.isNaN(end.getTime())) {
    if (end.getTime() < now.getTime()) return "expired";
    if (end.getTime() - now.getTime() <= EXPIRING_SOON_MS) return "expiring_soon";
  }
  return "active";
}

export function rentalContractLifecycleLabel(status: RentalContractLifecycleStatus): string {
  switch (status) {
    case "upcoming":
      return "Upcoming";
    case "active":
      return "Active";
    case "expiring_soon":
      return "Expiring soon";
    case "expired":
      return "Expired";
  }
}

export function rentalContractLifecycleBadgeClass(status: RentalContractLifecycleStatus): string {
  switch (status) {
    case "upcoming":
      return "bg-sky-50 text-sky-700";
    case "active":
      return "bg-emerald-50 text-emerald-700";
    case "expiring_soon":
      return "bg-amber-50 text-amber-700";
    case "expired":
      return "bg-stone-100 text-stone-600";
  }
}

export function rentalContractLifecycleDotClass(status: RentalContractLifecycleStatus): string {
  switch (status) {
    case "upcoming":
      return "bg-sky-500";
    case "active":
      return "bg-emerald-500";
    case "expiring_soon":
      return "bg-amber-500";
    case "expired":
      return "bg-stone-400";
  }
}

import type { MaintenanceTicketStatus } from "../shared/maintenance.types";

export function maintenanceStatusLabel(status: MaintenanceTicketStatus): string {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "AWAITING_CUSTOMER_CONFIRMATION":
      return "Awaiting customer";
    case "CUSTOMER_CONFIRMED":
      return "Customer confirmed";
    case "APPROVED":
      return "Approved";
    case "INPROGRESS":
      return "Doing";
    case "RESOLVED":
      return "Resolved";
    default:
      return status;
  }
}

export function maintenanceStatusBadgeClass(status: MaintenanceTicketStatus): string {
  switch (status) {
    case "PENDING":
      return "bg-amber-50 text-amber-950 ring-1 ring-amber-200";
    case "AWAITING_CUSTOMER_CONFIRMATION":
      return "bg-orange-50 text-orange-950 ring-1 ring-orange-200";
    case "CUSTOMER_CONFIRMED":
      return "bg-teal-50 text-teal-950 ring-1 ring-teal-200";
    case "APPROVED":
      return "bg-violet-50 text-violet-950 ring-1 ring-violet-200";
    case "INPROGRESS":
      return "bg-sky-50 text-sky-950 ring-1 ring-sky-200";
    case "RESOLVED":
      return "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export type MaintenanceAdminAction =
  | { kind: "propose" }
  | { kind: "approve" }
  | { kind: "status"; status: MaintenanceTicketStatus };

export function nextAdminAction(
  current: MaintenanceTicketStatus,
): MaintenanceAdminAction | null {
  if (current === "PENDING" || current === "AWAITING_CUSTOMER_CONFIRMATION") {
    return { kind: "propose" };
  }
  if (current === "CUSTOMER_CONFIRMED") {
    return { kind: "approve" };
  }
  if (current === "APPROVED") {
    return { kind: "status", status: "INPROGRESS" };
  }
  if (current === "INPROGRESS") {
    return { kind: "status", status: "RESOLVED" };
  }
  return null;
}

/** @deprecated Use nextAdminAction */
export function nextAdminStatus(
  current: MaintenanceTicketStatus,
): MaintenanceTicketStatus | null {
  const action = nextAdminAction(current);
  if (action?.kind === "status") return action.status;
  if (action?.kind === "approve") return "APPROVED";
  return null;
}

import type { MaintenanceTicketStatus } from "../maintenance.types";

export function maintenanceStatusLabel(status: MaintenanceTicketStatus): string {
  switch (status) {
    case "PENDING":
      return "Pending";
    case "AWAITING_CUSTOMER_CONFIRMATION":
      return "Confirm charge";
    case "CUSTOMER_CONFIRMED":
      return "Confirmed — awaiting invoice";
    case "APPROVED":
      return "Approved";
    case "IN_PROGRESS":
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
    case "IN_PROGRESS":
      return "bg-sky-50 text-sky-950 ring-1 ring-sky-200";
    case "RESOLVED":
      return "bg-emerald-50 text-emerald-950 ring-1 ring-emerald-200";
    default:
      return "bg-muted text-muted-foreground";
  }
}

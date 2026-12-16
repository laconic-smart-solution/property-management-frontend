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
      return "In progress";
    case "RESOLVED":
      return "Resolved";
    default:
      return status;
  }
}

export function maintenanceStatusBadgeClass(status: MaintenanceTicketStatus): string {
  switch (status) {
    case "PENDING":
      return "bg-warning-soft text-warning ring-1 ring-warning/25";
    case "AWAITING_CUSTOMER_CONFIRMATION":
      return "bg-brass-soft text-brass-ink ring-1 ring-brass/30";
    case "CUSTOMER_CONFIRMED":
      return "bg-success-soft text-success ring-1 ring-success/25";
    case "APPROVED":
      return "bg-primary/10 text-primary ring-1 ring-primary/20";
    case "IN_PROGRESS":
      return "bg-accent text-accent-foreground ring-1 ring-border";
    case "RESOLVED":
      return "bg-success-soft text-success ring-1 ring-success/25";
    default:
      return "bg-muted text-muted-foreground";
  }
}

export function maintenanceIsOpen(status: MaintenanceTicketStatus): boolean {
  return status !== "RESOLVED";
}

/** Index in the 4-step progress bar: Submitted → Approved → In progress → Resolved. */
export function maintenanceProgressIndex(status: MaintenanceTicketStatus): number {
  switch (status) {
    case "PENDING":
    case "AWAITING_CUSTOMER_CONFIRMATION":
      return 0;
    case "CUSTOMER_CONFIRMED":
    case "APPROVED":
      return 1;
    case "IN_PROGRESS":
      return 2;
    case "RESOLVED":
      return 3;
    default:
      return 0;
  }
}

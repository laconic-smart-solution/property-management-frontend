import type { MaintenanceTicketStatus } from "../shared/maintenance.types";

export function maintenanceStatusLabel(status: MaintenanceTicketStatus): string {
  switch (status) {
    case "PENDING":
      return "Pending";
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

export function nextAdminStatus(
  current: MaintenanceTicketStatus,
): MaintenanceTicketStatus | null {
  if (current === "PENDING") return "APPROVED";
  if (current === "APPROVED") return "INPROGRESS";
  if (current === "INPROGRESS") return "RESOLVED";
  return null;
}

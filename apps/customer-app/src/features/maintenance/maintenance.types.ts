export type MaintenanceTicketStatus = "PENDING" | "IN_PROGRESS" | "RESOLVED";

export type MaintenanceTicket = {
  id: string;
  ticketNumber: string;
  leaseId: string;
  leaseLabel: string;
  customerName: string;
  title: string;
  description: string;
  status: MaintenanceTicketStatus;
  submittedAt: string;
  updatedAt: string;
};

export type MaintenanceTicketStatus = "PENDING" | "APPROVED" | "INPROGRESS" | "RESOLVED";
export type MaintenanceTicketEntityType = "PROJECT" | "BUILDING" | "FLOOR" | "UNIT";

export type MaintenanceTicket = {
  id: string;
  ticketNumber: string;
  contractId?: string;
  entityType: MaintenanceTicketEntityType;
  entityId: string;
  entityLabel: string;
  createdByFullName?: string;
  title: string;
  description: string;
  status: MaintenanceTicketStatus;
  submittedAt: string;
  updatedAt: string;
};

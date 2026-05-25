export type MaintenanceTicketStatus =
  | "PENDING"
  | "AWAITING_CUSTOMER_CONFIRMATION"
  | "CUSTOMER_CONFIRMED"
  | "APPROVED"
  | "INPROGRESS"
  | "RESOLVED";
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
  proposedCustomerChargeThb?: number;
  proposedTotalMaintenanceThb?: number;
  customerConfirmedAt?: string;
  unitStatusBeforeMaintenance?: string;
  linkedUnitCurrentStatus?: string;
};

/** `POST /maintenance-tickets/summary` — KPI buckets (filter.status ignored). */
export type MaintenanceTicketSummary = {
  total: number;
  pending: number;
  awaitingCustomerConfirmation: number;
  customerConfirmed: number;
  approved: number;
  inProgress: number;
  resolved: number;
};

export type MaintenanceTicketsPageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

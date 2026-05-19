export type MaintenanceTicketStatus =
  | "PENDING"
  | "AWAITING_CUSTOMER_CONFIRMATION"
  | "CUSTOMER_CONFIRMED"
  | "APPROVED"
  | "IN_PROGRESS"
  | "RESOLVED";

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
  feeTypeId?: string;
  feeTypeName?: string;
  customerFeePercentageSnapshot?: number;
  proposedCustomerChargeThb?: number;
  proposedTotalMaintenanceThb?: number;
  customerConfirmedAt?: string;
};

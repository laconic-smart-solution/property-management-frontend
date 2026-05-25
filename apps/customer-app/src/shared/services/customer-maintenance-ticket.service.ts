import type {
  MaintenanceTicket,
  MaintenanceTicketStatus,
} from "@customer-app/features/maintenance/maintenance.types";
import { customerMaintenanceClient } from "@customer-app/shared/api/customer-maintenance-client";

type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

/** Mirrors OpenAPI `MaintenanceTicketDto` (api-docs.json). */
type MaintenanceTicketDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number;
  contractId?: number;
  entityType?: string;
  entityId?: number;
  ticketNumber?: string;
  title?: string;
  description?: string;
  status?: string;
  createdByUserId?: number;
  createdByFullName?: string;
  feeTypeId?: number;
  feeTypeName?: string;
  customerFeePercentageSnapshot?: number;
  proposedCustomerChargeThb?: number;
  proposedTotalMaintenanceThb?: number;
  customerConfirmedAt?: string;
};

function normalizeStatus(raw: string | undefined): MaintenanceTicketStatus {
  const u = String(raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");
  if (u === "AWAITING_CUSTOMER_CONFIRMATION" || u === "AWAITING_CUSTOMER") {
    return "AWAITING_CUSTOMER_CONFIRMATION";
  }
  if (u === "CUSTOMER_CONFIRMED") {
    return "CUSTOMER_CONFIRMED";
  }
  if (u === "APPROVED") {
    return "APPROVED";
  }
  if (u === "IN_PROGRESS" || u === "INPROGRESS" || u === "RESOLVED" || u === "PENDING") {
    if (u === "INPROGRESS") return "IN_PROGRESS";
    return u as MaintenanceTicketStatus;
  }
  if (
    u === "OPEN" ||
    u === "NEW" ||
    u === "SUBMITTED" ||
    u === "QUEUED" ||
    u === ""
  ) {
    return "PENDING";
  }
  if (
    u === "CLOSED" ||
    u === "DONE" ||
    u === "COMPLETED" ||
    u === "INVALID" ||
    u === "CANCELLED"
  ) {
    return "RESOLVED";
  }
  if (u.includes("PROGRESS")) return "IN_PROGRESS";
  return "PENDING";
}

function toTicket(row: MaintenanceTicketDto): MaintenanceTicket {
  const id = String(row.id ?? "");
  const submittedAt =
    row.createdAt ?? row.updatedAt ?? new Date().toISOString();
  const updatedAt = row.updatedAt ?? submittedAt;
  return {
    id,
    ticketNumber: row.ticketNumber ?? "-",
    leaseId: String(row.contractId ?? ""),
    leaseLabel: "-",
    customerName: row.createdByFullName?.trim() || "-",
    title: row.title ?? "-",
    description: row.description ?? "",
    status: normalizeStatus(row.status),
    submittedAt,
    updatedAt,
    feeTypeId:
      row.feeTypeId != null && Number.isFinite(row.feeTypeId)
        ? String(row.feeTypeId)
        : undefined,
    feeTypeName: row.feeTypeName?.trim(),
    customerFeePercentageSnapshot:
      typeof row.customerFeePercentageSnapshot === "number"
        ? row.customerFeePercentageSnapshot
        : row.customerFeePercentageSnapshot != null
          ? Number(row.customerFeePercentageSnapshot)
          : undefined,
    proposedCustomerChargeThb:
      row.proposedCustomerChargeThb != null && Number.isFinite(Number(row.proposedCustomerChargeThb))
        ? Number(row.proposedCustomerChargeThb)
        : undefined,
    proposedTotalMaintenanceThb:
      row.proposedTotalMaintenanceThb != null &&
      Number.isFinite(Number(row.proposedTotalMaintenanceThb))
        ? Number(row.proposedTotalMaintenanceThb)
        : undefined,
    customerConfirmedAt: row.customerConfirmedAt,
  };
}

export const customerMaintenanceTicketService = {
  /** POST `/maintenance-tickets/pageable` — scoped by auth / org on the server. */
  pageMine: async (): Promise<MaintenanceTicket[]> => {
    const res = await customerMaintenanceClient.post<
      ApiEnvelope<MaintenanceTicketDto[]>
    >("/maintenance-tickets/pageable", {
      pageNumber: 1,
      pageSize: 500,
      sortBy: "createdAt",
      sortOrder: "DESC",
      filter: {},
    });
    const rows = Array.isArray(res.data.data) ? res.data.data : [];
    return rows.map(toTicket);
  },

  /** POST `/maintenance-tickets`. */
  createMine: async (body: {
    leaseContractId: number;
    title: string;
    description: string;
    entityType: string;
    entityId: number;
    feeTypeId?: number;
  }): Promise<MaintenanceTicket> => {
    const res = await customerMaintenanceClient.post<
      ApiEnvelope<MaintenanceTicketDto>
    >("/maintenance-tickets", {
      contractId: body.leaseContractId,
      title: body.title,
      description: body.description,
      entityType: body.entityType,
      entityId: body.entityId,
      ...(body.feeTypeId != null ? { feeTypeId: body.feeTypeId } : {}),
    });
    return toTicket(res.data.data ?? {});
  },

  /** GET `/maintenance-tickets/{id}`. */
  getMineById: async (id: string): Promise<MaintenanceTicket> => {
    const res = await customerMaintenanceClient.get<
      ApiEnvelope<MaintenanceTicketDto>
    >(`/maintenance-tickets/${encodeURIComponent(id)}`);
    return toTicket(res.data.data ?? {});
  },

  confirmProposedChargeMine: async (id: string): Promise<MaintenanceTicket> => {
    const res = await customerMaintenanceClient.post<
      ApiEnvelope<MaintenanceTicketDto>
    >(`/maintenance-tickets/${encodeURIComponent(id)}/confirm-proposed-charge`);
    return toTicket(res.data.data ?? {});
  },
};

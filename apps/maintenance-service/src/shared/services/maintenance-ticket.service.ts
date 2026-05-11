import { maintenanceClient } from "../api/maintenance-client";
import type {
  MaintenanceTicket,
  MaintenanceTicketEntityType,
  MaintenanceTicketStatus,
} from "../maintenance.types";

type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

type TicketRow = {
  id?: number;
  organizationId?: number;
  contractId?: number;
  entityType?: MaintenanceTicketEntityType;
  entityId?: number;
  createdByFullName?: string;
  ticketNumber?: string;
  title?: string;
  description?: string;
  status?: MaintenanceTicketStatus;
  updatedAt?: string;
  createdAt?: string;
};

function toTicket(row: TicketRow): MaintenanceTicket {
  const submittedAt = row.createdAt ?? new Date().toISOString();
  const entityType = row.entityType ?? "UNIT";
  const entityId = String(row.entityId ?? "");
  return {
    id: String(row.id ?? ""),
    contractId: row.contractId != null ? String(row.contractId) : undefined,
    entityType,
    entityId,
    entityLabel: entityId ? `${entityType} #${entityId}` : entityType,
    createdByFullName: row.createdByFullName?.trim() || undefined,
    ticketNumber: row.ticketNumber ?? "-",
    title: row.title ?? "-",
    description: row.description ?? "",
    status: row.status ?? "PENDING",
    submittedAt,
    updatedAt: row.updatedAt ?? submittedAt,
  };
}

export const maintenanceTicketService = {
  pageAdmin: async (): Promise<MaintenanceTicket[]> => {
    const res = await maintenanceClient.post<ApiEnvelope<TicketRow[]>>(
      "/maintenance-tickets/pageable",
      {
        pageNumber: 1,
        pageSize: 200,
        sortBy: "updatedAt",
        sortOrder: "DESC",
      },
    );
    const rows = Array.isArray(res.data.data) ? res.data.data : [];
    return rows.map(toTicket);
  },

  getByIdAdmin: async (id: string): Promise<MaintenanceTicket> => {
    const res = await maintenanceClient.get<ApiEnvelope<TicketRow>>(
      `/maintenance-tickets/${id}`,
    );
    return toTicket(res.data.data ?? {});
  },

  createAdmin: async (body: {
    contractId?: number;
    entityType: MaintenanceTicketEntityType;
    entityId: number;
    title: string;
    description: string;
    status?: MaintenanceTicketStatus;
    ticketNumber?: string;
    feeTypeId?: number;
    autoApprove?: boolean;
    billCustomerOnline?: boolean;
    customerChargeThb?: number;
    totalMaintenanceThb?: number;
    /** Lily: notify customer emails for these booking IDs (admin “create anyway” on UNIT). */
    notifyAffectedBookingIds?: number[];
  }): Promise<MaintenanceTicket> => {
    const auto = Boolean(body.autoApprove);
    const payload: Record<string, unknown> = {
      entityType: body.entityType,
      entityId: body.entityId,
      title: body.title,
      description: body.description,
    };
    if (body.contractId != null && body.contractId > 0) {
      payload.contractId = body.contractId;
    }
    if (body.notifyAffectedBookingIds != null && body.notifyAffectedBookingIds.length > 0) {
      payload.notifyAffectedBookingIds = body.notifyAffectedBookingIds;
    }
    if (body.ticketNumber != null && body.ticketNumber.trim()) {
      payload.ticketNumber = body.ticketNumber.trim();
    }
    if (auto) {
      payload.autoApprove = true;
      payload.billCustomerOnline = body.billCustomerOnline ?? true;
      payload.customerChargeThb = body.customerChargeThb;
      if (
        body.totalMaintenanceThb != null &&
        Number.isFinite(body.totalMaintenanceThb)
      ) {
        payload.totalMaintenanceThb = body.totalMaintenanceThb;
      }
      if (body.feeTypeId != null && body.feeTypeId > 0) {
        payload.feeTypeId = body.feeTypeId;
      }
    } else {
      payload.status = body.status ?? "PENDING";
    }

    const res = await maintenanceClient.post<ApiEnvelope<TicketRow>>("/maintenance-tickets", payload);
    return toTicket(res.data.data ?? {});
  },

  changeStatus: async (
    id: string,
    status: MaintenanceTicketStatus,
    options?: { customerChargeThb?: number; totalMaintenanceThb?: number },
  ): Promise<MaintenanceTicket> => {
    const current = await maintenanceTicketService.getByIdAdmin(id);
    const res = await maintenanceClient.put<ApiEnvelope<TicketRow>>(
      `/maintenance-tickets/${id}`,
      {
        contractId: current.contractId ? Number(current.contractId) : null,
        entityType: current.entityType,
        entityId: Number(current.entityId),
        ticketNumber: current.ticketNumber === "-" ? null : current.ticketNumber,
        title: current.title,
        description: current.description,
        status,
        ...(status === "APPROVED" && options?.customerChargeThb != null
          ? {
              customerChargeThb: options.customerChargeThb,
              ...(options.totalMaintenanceThb != null &&
              Number.isFinite(options.totalMaintenanceThb)
                ? { totalMaintenanceThb: options.totalMaintenanceThb }
                : {}),
            }
          : {}),
      },
    );
    return toTicket(res.data.data ?? {});
  },
};

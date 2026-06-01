import { maintenanceClient } from "../api/maintenance-client";
import type {
  MaintenanceTicket,
  MaintenanceTicketEntityType,
  MaintenanceTicketStatus,
  MaintenanceTicketSummary,
  MaintenanceTicketsPageMeta,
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
  proposedCustomerChargeThb?: number;
  proposedTotalMaintenanceThb?: number;
  customerConfirmedAt?: string;
  unitStatusBeforeMaintenance?: string;
  linkedUnitCurrentStatus?: string;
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
    proposedCustomerChargeThb:
      row.proposedCustomerChargeThb != null && Number.isFinite(row.proposedCustomerChargeThb)
        ? row.proposedCustomerChargeThb
        : undefined,
    proposedTotalMaintenanceThb:
      row.proposedTotalMaintenanceThb != null && Number.isFinite(row.proposedTotalMaintenanceThb)
        ? row.proposedTotalMaintenanceThb
        : undefined,
    customerConfirmedAt: row.customerConfirmedAt,
    unitStatusBeforeMaintenance: row.unitStatusBeforeMaintenance?.trim() || undefined,
    linkedUnitCurrentStatus: row.linkedUnitCurrentStatus?.trim() || undefined,
  };
}

function parsePageMeta(raw: unknown): MaintenanceTicketsPageMeta | null {
  if (raw == null || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  const page = Number(m.page);
  const size = Number(m.size);
  const totalElements = Number(m.totalElements);
  const totalPages = Number(m.totalPages);
  if (![page, size, totalElements, totalPages].every((n) => Number.isFinite(n))) return null;
  return { page, size, totalElements, totalPages };
}

export type MaintenanceTicketsPageableBody = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: {
    organizationId?: number;
    contractId?: number;
    entityType?: string;
    entityId?: number;
    ticketNumber?: string;
    title?: string;
    status?: MaintenanceTicketStatus;
  };
};

export async function postMaintenanceTicketsPageable(
  body: MaintenanceTicketsPageableBody,
): Promise<{ data: MaintenanceTicket[]; meta: MaintenanceTicketsPageMeta | null }> {
  const res = await maintenanceClient.post<ApiEnvelope<TicketRow[]>>("/maintenance-tickets/pageable", {
    pageNumber: body.pageNumber,
    pageSize: body.pageSize,
    sortBy: body.sortBy ?? "updatedAt",
    sortOrder: body.sortOrder ?? "DESC",
    filter: body.filter ?? {},
  });
  const payload = res.data;
  if (!payload.success || payload.data == null) {
    throw new Error(payload.message || "Failed to load maintenance tickets");
  }
  const rows = Array.isArray(payload.data) ? payload.data : [];
  return { data: rows.map(toTicket), meta: parsePageMeta(payload.meta) };
}

export async function postMaintenanceTicketsSummary(body?: {
  filter?: MaintenanceTicketsPageableBody["filter"];
}): Promise<MaintenanceTicketSummary> {
  const res = await maintenanceClient.post<ApiEnvelope<MaintenanceTicketSummary>>(
    "/maintenance-tickets/summary",
    body ?? {},
  );
  const payload = res.data;
  if (!payload.success || payload.data == null) {
    throw new Error(payload.message || "Failed to load maintenance summary");
  }
  const d = payload.data;
  return {
    total: Number(d.total) || 0,
    pending: Number(d.pending) || 0,
    awaitingCustomerConfirmation: Number(d.awaitingCustomerConfirmation) || 0,
    customerConfirmed: Number(d.customerConfirmed) || 0,
    approved: Number(d.approved) || 0,
    inProgress: Number(d.inProgress) || 0,
    resolved: Number(d.resolved) || 0,
  };
}

export const maintenanceTicketService = {
  postMaintenanceTicketsPageable,
  postMaintenanceTicketsSummary,

  getByIdAdmin: async (id: string): Promise<MaintenanceTicket> => {
    const res = await maintenanceClient.get<ApiEnvelope<TicketRow>>(`/maintenance-tickets/${id}`);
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

  proposeCharge: async (
    id: string,
    options: { customerChargeThb: number; totalMaintenanceThb?: number },
  ): Promise<MaintenanceTicket> => {
    const res = await maintenanceClient.post<ApiEnvelope<TicketRow>>(
      `/maintenance-tickets/${encodeURIComponent(id)}/propose-charge`,
      {
        customerChargeThb: options.customerChargeThb,
        ...(options.totalMaintenanceThb != null &&
        Number.isFinite(options.totalMaintenanceThb)
          ? { totalMaintenanceThb: options.totalMaintenanceThb }
          : {}),
      },
    );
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

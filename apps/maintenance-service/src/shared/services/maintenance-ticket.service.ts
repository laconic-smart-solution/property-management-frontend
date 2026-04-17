import { maintenanceClient } from "../api/maintenance-client";
import type { MaintenanceTicket, MaintenanceTicketStatus } from "../maintenance.types";

type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

type TicketRow = {
  id?: number;
  ticketNumber?: string;
  leaseContractId?: number;
  leaseLabel?: string;
  customerName?: string;
  title?: string;
  description?: string;
  status?: MaintenanceTicketStatus;
  submittedAt?: string;
  updatedAt?: string;
  createdAt?: string;
};

function toTicket(row: TicketRow): MaintenanceTicket {
  const id = String(row.id ?? "");
  const submittedAt = row.submittedAt ?? row.createdAt ?? new Date().toISOString();
  return {
    id,
    ticketNumber: row.ticketNumber ?? "-",
    leaseId: String(row.leaseContractId ?? ""),
    leaseLabel: row.leaseLabel ?? "-",
    customerName: row.customerName ?? "-",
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
      "/maintenance/tickets/pageable",
      {
        pageNumber: 1,
        pageSize: 200,
        sortBy: "createdAt",
        sortOrder: "DESC",
      },
    );
    const rows = Array.isArray(res.data.data) ? res.data.data : [];
    return rows.map(toTicket);
  },

  getByIdAdmin: async (id: string): Promise<MaintenanceTicket> => {
    const res = await maintenanceClient.get<ApiEnvelope<TicketRow>>(
      `/maintenance/tickets/${id}`,
    );
    return toTicket(res.data.data ?? {});
  },

  changeStatus: async (
    id: string,
    status: MaintenanceTicketStatus,
  ): Promise<MaintenanceTicket> => {
    const res = await maintenanceClient.patch<ApiEnvelope<TicketRow>>(
      `/maintenance/tickets/${id}/status`,
      { status },
    );
    return toTicket(res.data.data ?? {});
  },
};

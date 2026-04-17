import { custTnntClient } from "../api/cust-tnnt-client";
import type { MaintenanceTicket, MaintenanceTicketStatus } from "@customer-app/features/maintenance/maintenance.types";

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

export const customerMaintenanceTicketService = {
  pageMine: async (): Promise<MaintenanceTicket[]> => {
    const res = await custTnntClient.post<ApiEnvelope<TicketRow[]>>(
      "/maintenance/tickets/my/pageable",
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

  createMine: async (body: {
    leaseContractId: number;
    title: string;
    description: string;
  }): Promise<MaintenanceTicket> => {
    const res = await custTnntClient.post<ApiEnvelope<TicketRow>>(
      "/maintenance/tickets/my",
      body,
    );
    return toTicket(res.data.data ?? {});
  },

  getMineById: async (id: string): Promise<MaintenanceTicket> => {
    const res = await custTnntClient.get<ApiEnvelope<TicketRow>>(
      `/maintenance/tickets/my/${id}`,
    );
    return toTicket(res.data.data ?? {});
  },
};

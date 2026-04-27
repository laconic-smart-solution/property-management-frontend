import type { MaintenanceTicket, MaintenanceTicketStatus } from "./maintenance.types";

/** Shared with customer-app for mock demos (same browser). */
export const MAINTENANCE_MOCK_STORAGE_KEY = "pm-fe-maintenance-tickets-v1";

export const MAINTENANCE_TICKETS_MOCK_EVENT = "pm-fe-maintenance-tickets-changed";

function parseStored(raw: string | null): MaintenanceTicket[] | null {
  if (raw === null) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed as MaintenanceTicket[];
  } catch {
    return null;
  }
}

export function readMaintenanceTickets(): MaintenanceTicket[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(MAINTENANCE_MOCK_STORAGE_KEY);
  if (raw === null) {
    localStorage.setItem(MAINTENANCE_MOCK_STORAGE_KEY, JSON.stringify([]));
    return [];
  }
  const parsed = parseStored(raw);
  return parsed ?? [];
}

export function writeMaintenanceTickets(tickets: MaintenanceTicket[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(MAINTENANCE_MOCK_STORAGE_KEY, JSON.stringify(tickets));
  window.dispatchEvent(new Event(MAINTENANCE_TICKETS_MOCK_EVENT));
}

export function updateMaintenanceTicketStatus(
  id: string,
  status: MaintenanceTicketStatus,
): MaintenanceTicket[] {
  const now = new Date().toISOString();
  const next = readMaintenanceTickets().map((t) =>
    t.id === id ? { ...t, status, updatedAt: now } : t,
  );
  writeMaintenanceTickets(next);
  return next;
}

export type NewMaintenanceTicketInput = Pick<
  MaintenanceTicket,
  "entityType" | "entityId" | "entityLabel" | "title" | "description"
>;

export function appendMaintenanceTicket(input: NewMaintenanceTicketInput): MaintenanceTicket {
  const now = new Date().toISOString();
  const id = `tk-${Date.now()}`;
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  const ticketNumber = `MR-${new Date().getFullYear()}-${suffix}`;
  const full: MaintenanceTicket = {
    ...input,
    id,
    ticketNumber,
    contractId: "",
    status: "PENDING",
    submittedAt: now,
    updatedAt: now,
  };
  const next = [full, ...readMaintenanceTickets()];
  writeMaintenanceTickets(next);
  return full;
}

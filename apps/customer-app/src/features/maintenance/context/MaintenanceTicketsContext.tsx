import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { MaintenanceTicket } from "../maintenance.types";
import { customerMaintenanceTicketService } from "@customer-app/shared/services/customer-maintenance-ticket.service";

type Value = {
  tickets: MaintenanceTicket[];
  loading: boolean;
  refresh: () => Promise<void>;
  createTicket: (input: {
    leaseId: string;
    leaseLabel: string;
    customerName: string;
    title: string;
    description: string;
    entityType: string;
    entityId: number;
    feeTypeId?: number;
  }) => Promise<MaintenanceTicket>;
};

const Ctx = createContext<Value | null>(null);

export function MaintenanceTicketsProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await customerMaintenanceTicketService.pageMine();
      setTickets(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  const createTicket = useCallback(async (input: {
    leaseId: string;
    leaseLabel: string;
    customerName: string;
    title: string;
    description: string;
    entityType: string;
    entityId: number;
    feeTypeId?: number;
  }) => {
    const created = await customerMaintenanceTicketService.createMine({
      leaseContractId: Number(input.leaseId),
      title: input.title,
      description: input.description,
      entityType: input.entityType,
      entityId: input.entityId,
      ...(input.feeTypeId != null ? { feeTypeId: input.feeTypeId } : {}),
    });
    setTickets((prev) => [created, ...prev]);
    return created;
  }, []);

  const value = useMemo(
    () => ({ tickets, loading, refresh, createTicket }),
    [tickets, loading, refresh, createTicket],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMaintenanceTickets() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMaintenanceTickets must be used within MaintenanceTicketsProvider");
  return v;
}

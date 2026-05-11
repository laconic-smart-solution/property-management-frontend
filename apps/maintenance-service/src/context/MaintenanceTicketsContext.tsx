import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { MaintenanceTicket, MaintenanceTicketStatus } from "../shared/maintenance.types";
import { maintenanceTicketService } from "../shared/services/maintenance-ticket.service";

type MaintenanceTicketsContextValue = {
  tickets: MaintenanceTicket[];
  loading: boolean;
  refresh: () => Promise<void>;
  createTicket: (args: {
    entityType: "PROJECT" | "BUILDING" | "FLOOR" | "UNIT";
    entityId: number;
    title: string;
    description: string;
    notifyAffectedBookingIds?: number[];
    contractId?: number;
    feeTypeId?: number;
    autoApprove?: boolean;
    billCustomerOnline?: boolean;
    customerChargeThb?: number;
    totalMaintenanceThb?: number;
  }) => Promise<void>;
  setTicketStatus: (
    id: string,
    status: MaintenanceTicketStatus,
    options?: { customerChargeThb?: number; totalMaintenanceThb?: number },
  ) => Promise<void>;
};

const MaintenanceTicketsContext = createContext<MaintenanceTicketsContextValue | null>(
  null,
);

export function MaintenanceTicketsProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<MaintenanceTicket[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await maintenanceTicketService.pageAdmin();
      setTickets(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  const createTicket = useCallback(
    async (args: {
      entityType: "PROJECT" | "BUILDING" | "FLOOR" | "UNIT";
      entityId: number;
      title: string;
      description: string;
      notifyAffectedBookingIds?: number[];
      contractId?: number;
      feeTypeId?: number;
      autoApprove?: boolean;
      billCustomerOnline?: boolean;
      customerChargeThb?: number;
      totalMaintenanceThb?: number;
    }) => {
      const created = await maintenanceTicketService.createAdmin(args);
      setTickets((prev) => [created, ...prev]);
    },
    [],
  );

  const setTicketStatus = useCallback(
    async (
      id: string,
      status: MaintenanceTicketStatus,
      options?: { customerChargeThb?: number; totalMaintenanceThb?: number },
    ) => {
      const updated = await maintenanceTicketService.changeStatus(id, status, options);
      setTickets((prev) => prev.map((ticket) => (ticket.id === id ? updated : ticket)));
    },
    [],
  );

  const value = useMemo(
    () => ({ tickets, loading, refresh, createTicket, setTicketStatus }),
    [tickets, loading, refresh, createTicket, setTicketStatus],
  );

  return (
    <MaintenanceTicketsContext.Provider value={value}>
      {children}
    </MaintenanceTicketsContext.Provider>
  );
}

export function useMaintenanceTickets() {
  const ctx = useContext(MaintenanceTicketsContext);
  if (!ctx) {
    throw new Error("useMaintenanceTickets must be used within MaintenanceTicketsProvider");
  }
  return ctx;
}

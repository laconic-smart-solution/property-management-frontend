import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { MaintenanceTicket, MaintenanceTicketStatus } from "../shared/maintenance.types";
import {
  MAINTENANCE_TICKETS_MOCK_EVENT,
  readMaintenanceTickets,
  updateMaintenanceTicketStatus,
} from "../shared/mock-ticket-storage";

type MaintenanceTicketsContextValue = {
  tickets: MaintenanceTicket[];
  refresh: () => void;
  setTicketStatus: (id: string, status: MaintenanceTicketStatus) => void;
};

const MaintenanceTicketsContext = createContext<MaintenanceTicketsContextValue | null>(
  null,
);

export function MaintenanceTicketsProvider({ children }: { children: ReactNode }) {
  const [tickets, setTickets] = useState<MaintenanceTicket[]>(() => readMaintenanceTickets());

  const refresh = useCallback(() => {
    setTickets(readMaintenanceTickets());
  }, []);

  useEffect(() => {
    const onSync = () => setTickets(readMaintenanceTickets());
    window.addEventListener(MAINTENANCE_TICKETS_MOCK_EVENT, onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.removeEventListener(MAINTENANCE_TICKETS_MOCK_EVENT, onSync);
      window.removeEventListener("storage", onSync);
    };
  }, []);

  const setTicketStatus = useCallback((id: string, status: MaintenanceTicketStatus) => {
    const next = updateMaintenanceTicketStatus(id, status);
    setTickets(next);
  }, []);

  const value = useMemo(
    () => ({ tickets, refresh, setTicketStatus }),
    [tickets, refresh, setTicketStatus],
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

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { MaintenanceTicket } from "../maintenance.types";
import {
  appendMaintenanceTicket,
  MAINTENANCE_TICKETS_MOCK_EVENT,
  readMaintenanceTickets,
  type NewMaintenanceTicketInput,
} from "../lib/mock-ticket-storage";

type Value = {
  tickets: MaintenanceTicket[];
  refresh: () => void;
  createTicket: (input: NewMaintenanceTicketInput) => MaintenanceTicket;
};

const Ctx = createContext<Value | null>(null);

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

  const createTicket = useCallback((input: NewMaintenanceTicketInput) => {
    const created = appendMaintenanceTicket(input);
    setTickets(readMaintenanceTickets());
    return created;
  }, []);

  const value = useMemo(
    () => ({ tickets, refresh, createTicket }),
    [tickets, refresh, createTicket],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMaintenanceTickets() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useMaintenanceTickets must be used within MaintenanceTicketsProvider");
  return v;
}

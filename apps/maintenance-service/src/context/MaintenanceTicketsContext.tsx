import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { MaintenanceTicketStatus } from "../shared/maintenance.types";
import { maintenanceTicketService } from "../shared/services/maintenance-ticket.service";

export const maintenanceTicketsQueryKeys = {
  inbox: (page: number, pageSize: number, status: "ALL" | MaintenanceTicketStatus) =>
    ["maintenance-tickets", "inbox", { page, pageSize, status }] as const,
  summary: () => ["maintenance-tickets", "summary"] as const,
  detail: (id: string | undefined) => ["maintenance-ticket", id] as const,
};

type MaintenanceTicketsContextValue = {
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
  proposeCharge: (
    id: string,
    options: { customerChargeThb: number; totalMaintenanceThb?: number },
  ) => Promise<void>;
};

const MaintenanceTicketsContext = createContext<MaintenanceTicketsContextValue | null>(
  null,
);

export function MaintenanceTicketsProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();

  const invalidateAll = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["maintenance-tickets"] });
    await queryClient.invalidateQueries({ queryKey: ["maintenance-ticket"] });
  }, [queryClient]);

  const refresh = useCallback(async () => {
    await invalidateAll();
  }, [invalidateAll]);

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
      await maintenanceTicketService.createAdmin(args);
      await invalidateAll();
    },
    [invalidateAll],
  );

  const setTicketStatus = useCallback(
    async (
      id: string,
      status: MaintenanceTicketStatus,
      options?: { customerChargeThb?: number; totalMaintenanceThb?: number },
    ) => {
      await maintenanceTicketService.changeStatus(id, status, options);
      await invalidateAll();
    },
    [invalidateAll],
  );

  const proposeCharge = useCallback(
    async (
      id: string,
      options: { customerChargeThb: number; totalMaintenanceThb?: number },
    ) => {
      await maintenanceTicketService.proposeCharge(id, options);
      await invalidateAll();
    },
    [invalidateAll],
  );

  const value = useMemo(
    () => ({ refresh, createTicket, setTicketStatus, proposeCharge }),
    [refresh, createTicket, setTicketStatus, proposeCharge],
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

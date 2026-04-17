import { useEffect } from "react";
import { Outlet } from "react-router-dom";
import { Toaster } from "@repo/ui";
import { MaintenanceShell } from "../components/MaintenanceShell";
import {
  MaintenanceTicketsProvider,
  useMaintenanceTickets,
} from "../context/MaintenanceTicketsContext";

function MaintenanceModuleContent() {
  const { refresh } = useMaintenanceTickets();

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <MaintenanceShell>
      <Outlet />
    </MaintenanceShell>
  );
}

export function MaintenanceModuleLayout() {
  return (
    <MaintenanceTicketsProvider>
      <Toaster />
      <MaintenanceModuleContent />
    </MaintenanceTicketsProvider>
  );
}

import { Outlet } from "react-router-dom";
import { Toaster } from "@repo/ui";
import { MaintenanceShell } from "../components/MaintenanceShell";
import { MaintenanceTicketsProvider } from "../context/MaintenanceTicketsContext";

export function MaintenanceModuleLayout() {
  return (
    <MaintenanceTicketsProvider>
      <Toaster />
      <MaintenanceShell>
        <Outlet />
      </MaintenanceShell>
    </MaintenanceTicketsProvider>
  );
}

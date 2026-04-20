import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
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
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 60_000, retry: 1 },
        },
      }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <MaintenanceTicketsProvider>
        <Toaster />
        <MaintenanceModuleContent />
      </MaintenanceTicketsProvider>
    </QueryClientProvider>
  );
}

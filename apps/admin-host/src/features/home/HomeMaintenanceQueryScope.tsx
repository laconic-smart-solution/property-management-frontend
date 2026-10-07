import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";
import {
  MaintenanceTicketsProvider,
  useMaintenanceTickets,
} from "@maintenance-service/context/MaintenanceTicketsContext";

function MaintenanceTicketsRefreshOnMount() {
  const { refresh } = useMaintenanceTickets();

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return null;
}

/** Maintenance QueryClient + ticket context for Home tab — no duplicate Toaster. */
export function HomeMaintenanceQueryScope({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <MaintenanceTicketsProvider>
        <MaintenanceTicketsRefreshOnMount />
        {children}
      </MaintenanceTicketsProvider>
    </QueryClientProvider>
  );
}

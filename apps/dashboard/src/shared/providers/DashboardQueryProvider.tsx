import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@repo/ui";
import { type ReactNode } from "react";

const dashboardQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function DashboardQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={dashboardQueryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

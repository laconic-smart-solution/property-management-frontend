import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@repo/ui";
import { type ReactNode } from "react";

const rentalServiceQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function RentalServiceQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={rentalServiceQueryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

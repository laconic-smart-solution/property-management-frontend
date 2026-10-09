import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

/**
 * Property-module QueryClient for the Home property tab.
 * Separate from auth/host client so prtyKeys invalidation stays scoped;
 * omits an extra Toaster (host already has one via Auth/Sonner).
 */
export function HomePrtyQueryScope({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

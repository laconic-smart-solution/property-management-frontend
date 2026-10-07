import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { useState, type ReactNode } from "react";
import { getApiErrorMessage } from "@tenant-management/lib/get-api-error-message";

/**
 * Tenant-module QueryClient for the Home Users tab.
 * Omits an extra Toaster (host already has one).
 */
export function HomeTnntQueryScope({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            refetchOnWindowFocus: false,
            retry: 1,
          },
          mutations: {
            onError: (error) => {
              showToast.error({
                title: "Request failed",
                description: getApiErrorMessage(error),
              });
            },
          },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
}

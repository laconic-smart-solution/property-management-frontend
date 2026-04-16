import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";

const customerQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
    mutations: {
      retry: 0,
      onError: (error: unknown) => {
        showToast.error({
          title: "Request failed",
          description: extractApiErrorMessage(error),
        });
      },
    },
  },
});

/** TanStack Query scope for customer-app API hooks (`shared/queries/*`). */
export function CustomerQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={customerQueryClient}>{children}</QueryClientProvider>
  );
}

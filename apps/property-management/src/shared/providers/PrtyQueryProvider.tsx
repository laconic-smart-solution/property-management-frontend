import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { showToast, Toaster } from "@repo/ui";
import type { ReactNode } from "react";
import { getApiErrorMessage } from "@property-management/lib/get-api-error-message";

const prtyQueryClient = new QueryClient({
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
});

/** TanStack Query scope for property API hooks (`shared/queries/*`). */
export function PrtyQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={prtyQueryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

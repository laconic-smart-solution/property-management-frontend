import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { showToast, Toaster } from "@repo/ui";
import type { ReactNode } from "react";
import { getApiErrorMessage } from "@tenant-management/lib/get-api-error-message";

const tnntQueryClient = new QueryClient({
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

/** TanStack Query scope for tenant API hooks (`shared/queries/*`). */
export function TnntQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={tnntQueryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster, showToast } from "@repo/ui";
import type { ReactNode } from "react";

const commQueryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
    mutations: {
      onError: (error) => {
        showToast.error({
          title: "Failed to save",
          description: error instanceof Error ? error.message : "Please try again.",
        });
      },
    },
  },
});

export function CommQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={commQueryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

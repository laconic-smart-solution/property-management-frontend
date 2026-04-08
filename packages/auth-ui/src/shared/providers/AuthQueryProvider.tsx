import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const authQueryClient = new QueryClient({
  defaultOptions: {
    queries: { refetchOnWindowFocus: false, retry: 1 },
    mutations: { retry: 0 },
  },
});

export function AuthQueryProvider({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={authQueryClient}>{children}</QueryClientProvider>;
}

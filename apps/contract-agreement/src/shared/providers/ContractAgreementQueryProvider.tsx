import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@repo/ui";
import { type ReactNode } from "react";

const contractAgreementQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export function ContractAgreementQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={contractAgreementQueryClient}>
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

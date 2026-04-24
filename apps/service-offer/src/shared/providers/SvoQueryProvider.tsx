import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@repo/ui";
import { useEffect, type ReactNode } from "react";
import { SVO_MOCK_EVENT } from "@service-offer/shared/lib/svo-service-offer-storage";
import { svoQueryKeys } from "@service-offer/shared/queries/svo-query-keys";

const svoQueryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function StorageSync() {
  const qc = useQueryClient();
  useEffect(() => {
    const onChange = () => {
      void qc.invalidateQueries({ queryKey: svoQueryKeys.list() });
    };
    window.addEventListener("storage", onChange);
    window.addEventListener(SVO_MOCK_EVENT, onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener(SVO_MOCK_EVENT, onChange);
    };
  }, [qc]);
  return null;
}

export function SvoQueryProvider({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={svoQueryClient}>
      <StorageSync />
      {children}
      <Toaster />
    </QueryClientProvider>
  );
}

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { useState, type ReactNode } from "react";

/** Communication-module QueryClient for Home tab — no duplicate Toaster. */
export function HomeCommQueryScope({ children }: { children: ReactNode }) {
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
                title: "Failed to save",
                description:
                  error instanceof Error ? error.message : "Please try again.",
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

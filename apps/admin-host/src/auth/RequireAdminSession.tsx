import { useEffect, useState, type ReactNode } from "react";
import { clearAuthCookies, readSessionFromCookies } from "@repo/auth-shared";
import { AuthSessionLoading } from "@/auth/AuthSessionLoading";

function customerAppUrl(): string {
  return import.meta.env.VITE_CUSTOMER_APP_URL?.replace(/\/$/, "") ?? "";
}

export function RequireAdminSession({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<"loading" | "ok">("loading");

  useEffect(() => {
    const session = readSessionFromCookies();

    if (!session?.accessToken || !session.user) {
      clearAuthCookies();
      const returnUrl = encodeURIComponent(window.location.href);
      window.location.replace(`/login?returnUrl=${returnUrl}`);
      return;
    }

    if (session.user.role !== "admin") {
      const customer = customerAppUrl();
      if (customer) {
        window.location.replace(`${customer}/login?returnUrl=${encodeURIComponent(window.location.href)}`);
        return;
      }
      clearAuthCookies();
      window.location.replace(`/login`);
      return;
    }

    setGate("ok");
  }, []);

  if (gate === "loading") {
    return <AuthSessionLoading />;
  }

  return <>{children}</>;
}

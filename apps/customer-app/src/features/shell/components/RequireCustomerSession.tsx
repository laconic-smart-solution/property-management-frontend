import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { clearAuthCookies, readSessionFromCookies } from "@repo/auth-shared";

function adminAppUrl(): string {
  return import.meta.env.VITE_ADMIN_APP_URL?.replace(/\/$/, "") ?? "";
}

function SessionLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground">
      Checking sign-in…
    </div>
  );
}

export function RequireCustomerSession() {
  const [gate, setGate] = useState<"loading" | "ok">("loading");

  useEffect(() => {
    const session = readSessionFromCookies();

    if (!session?.accessToken || !session.user) {
      clearAuthCookies();
      const returnUrl = encodeURIComponent(window.location.href);
      window.location.replace(`/login?returnUrl=${returnUrl}`);
      return;
    }

    if (session.user.role !== "customer") {
      const admin = adminAppUrl();
      if (admin) {
        window.location.replace(
          `${admin}/login?returnUrl=${encodeURIComponent(window.location.href)}`,
        );
        return;
      }
      clearAuthCookies();
      window.location.replace(`/login`);
      return;
    }

    setGate("ok");
  }, []);

  if (gate === "loading") {
    return <SessionLoading />;
  }

  return <Outlet />;
}

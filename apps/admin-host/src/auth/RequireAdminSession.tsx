import { useEffect, useState, type ReactNode } from "react";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import { AuthSessionLoading } from "@/auth/AuthSessionLoading";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * TEMPORARY: the auth backend is down, so these route prefixes render without
 * a real session instead of bounce-to-login — currently just the (fully mock)
 * Dashboard module. Every other admin-host route still requires a real
 * session as before. The shell (sidebar/topbar/user menu) already renders a
 * neutral "Session unavailable" state with no user, so nothing crashes.
 *
 * Once the backend is back, delete this list (and this comment) to restore
 * normal auth everywhere. In the meantime, logging in via the demo flow
 * (any identifier containing "admin", e.g. "admin@demo.local") also works
 * with zero backend calls — `VITE_AUTH_MODE` defaults to "demo" already.
 */
const AUTH_BYPASS_PATH_PREFIXES = ["/workspace", "/dashboard"];

export function RequireAdminSession({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<"loading" | "ok">("loading");
  const navigate = useNavigate();
  const location = useLocation();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    const session = readSessionFromCookies();
    const bypassAuth = AUTH_BYPASS_PATH_PREFIXES.some((prefix) =>
      location.pathname.startsWith(prefix),
    );

    if (!session?.accessToken || !session.user) {
      if (bypassAuth) {
        setGate("ok");
        return;
      }
      logout();
      const returnUrl = encodeURIComponent(window.location.href);
      navigate(`/login?returnUrl=${returnUrl}`);
      return;
    }

    setGate("ok");
  }, [location.pathname, logout, navigate]);

  if (gate === "loading") {
    return <AuthSessionLoading />;
  }

  return <>{children}</>;
}

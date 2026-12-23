import { useEffect, useState, type ReactNode } from "react";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import { AuthSessionLoading } from "@/auth/AuthSessionLoading";
import { clearAdminOrgSessionConfirmation } from "@/lib/admin-org-session";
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
      clearAdminOrgSessionConfirmation();
      logout();
      const rawPath = window.location.pathname || location.pathname;
      const isAuthPath =
        rawPath === "/login" ||
        rawPath.startsWith("/login/") ||
        rawPath === "/logout" ||
        location.pathname === "/login" ||
        location.pathname === "/logout";
      const safeReturnHref = isAuthPath
        ? `${window.location.origin}/home`
        : window.location.href;
      const returnUrl = encodeURIComponent(safeReturnHref);
      navigate(`/login?returnUrl=${returnUrl}`, { replace: true });
      return;
    }

    setGate("ok");
  }, [location.pathname, logout, navigate]);

  if (gate === "loading") {
    return <AuthSessionLoading />;
  }

  return <>{children}</>;
}

import { useEffect, useState, type ReactNode } from "react";
import { readSessionFromCookies, type AuthUser } from "@repo/auth-shared";
import { authService, useAuthStore } from "@repo/auth-ui";
import { AuthSessionLoading } from "@/auth/AuthSessionLoading";
import { useNavigate } from "react-router-dom";

function customerAppUrl(): string {
  return import.meta.env.VITE_CUSTOMER_APP_URL?.replace(/\/$/, "") ?? "";
}

function userFromMe(
  me: Awaited<ReturnType<typeof authService.getMe>>,
  prev: AuthUser,
): AuthUser {
  const fullName =
    `${String(me.firstName ?? "").trim()} ${String(me.lastName ?? "").trim()}`.trim();
  return {
    id: String(me.id),
    email: String(me.email),
    name: fullName || String(me.username ?? me.email),
    role: String(me.roleName).toLowerCase() === "admin" ? "admin" : "customer",
    avatarUrl: prev.avatarUrl ?? null,
    phoneNumber: prev.phoneNumber ?? null,
    profilePictureUrl: prev.profilePictureUrl ?? null,
  };
}

export function RequireAdminSession({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<"loading" | "ok">("loading");
  const navigate = useNavigate();
  const login = useAuthStore((s) => s.login);
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    let cancelled = false;

    async function validate() {
      const session = readSessionFromCookies();

      if (!session?.accessToken || !session.user) {
        logout();
        const returnUrl = encodeURIComponent(window.location.href);
        navigate(`/login?returnUrl=${returnUrl}`);
        return;
      }

      try {
        if (session.user.role !== "admin") {
          const customer = customerAppUrl();
          if (customer) {
            navigate(
              `${customer}/login?returnUrl=${encodeURIComponent(window.location.href)}`,
            );
            return;
          }
          logout();
          navigate(`/login`);
          return;
        }

        setGate("ok");
      } catch {
        if (cancelled) return;
        logout();
        const returnUrl = encodeURIComponent(window.location.href);
        navigate(`/login?returnUrl=${returnUrl}`);
      }
    }

    void validate();
    return () => {
      cancelled = true;
    };
  }, [login, logout, navigate]);

  if (gate === "loading") {
    return <AuthSessionLoading />;
  }

  return <>{children}</>;
}

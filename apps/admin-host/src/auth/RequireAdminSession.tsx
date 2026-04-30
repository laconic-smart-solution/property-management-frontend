import { useEffect, useState, type ReactNode } from "react";
import { readSessionFromCookies } from "@repo/auth-shared";
import { useAuthStore } from "@repo/auth-ui";
import { AuthSessionLoading } from "@/auth/AuthSessionLoading";
import { useNavigate } from "react-router-dom";

export function RequireAdminSession({ children }: { children: ReactNode }) {
  const [gate, setGate] = useState<"loading" | "ok">("loading");
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);

  useEffect(() => {
    const session = readSessionFromCookies();

    if (!session?.accessToken || !session.user) {
      logout();
      const returnUrl = encodeURIComponent(window.location.href);
      navigate(`/login?returnUrl=${returnUrl}`);
      return;
    }

    setGate("ok");
  }, [logout, navigate]);

  if (gate === "loading") {
    return <AuthSessionLoading />;
  }

  return <>{children}</>;
}

import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuthJoinPath } from "../hooks/useAuthJoinPath";
import { useAuthStore } from "../store/auth.store";
import { useRouteOrganizationCode } from "../hooks/useRouteOrganizationCode";
import { orgScopedAuthSegment } from "../lib/auth-path";

export function LogoutPage() {
  const join = useAuthJoinPath();
  const logout = useAuthStore((s) => s.logout);
  const routeOrgCode = useRouteOrganizationCode();

  useEffect(() => {
    logout();
  }, [logout]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4">
      <p className="mb-4 text-sm text-muted-foreground">You are signed out.</p>
      <Link
        to={join(orgScopedAuthSegment(routeOrgCode, "login"))}
        className="text-sm font-medium text-primary underline underline-offset-2"
      >
        Sign in again
      </Link>
    </div>
  );
}

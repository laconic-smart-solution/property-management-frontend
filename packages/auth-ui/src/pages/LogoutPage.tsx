import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthJoinPath } from "../hooks/useAuthJoinPath";
import { useAuthStore } from "../store/auth.store";
import { useRouteOrganizationCode } from "../hooks/useRouteOrganizationCode";
import { orgScopedAuthSegment } from "../lib/auth-path";

export function LogoutPage() {
  const join = useAuthJoinPath();
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const routeOrgCode = useRouteOrganizationCode();

  useEffect(() => {
    logout();
    navigate(join(orgScopedAuthSegment(routeOrgCode, "login")), {
      replace: true,
    });
  }, [join, logout, navigate, routeOrgCode]);

  return null;
}

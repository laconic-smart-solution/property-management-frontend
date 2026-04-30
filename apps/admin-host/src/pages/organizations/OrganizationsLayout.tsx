import { Navigate, Outlet } from "react-router-dom";
import { isSessionAdmin } from "@/shared/auth/session-user-id";

export function OrganizationsLayout() {
  if (!isSessionAdmin()) {
    return <Navigate to="/home" replace />;
  }
  return <Outlet />;
}

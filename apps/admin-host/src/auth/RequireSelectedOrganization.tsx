import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { readSessionFromCookies } from "@repo/auth-shared";
import { hasConfirmedAdminOrgForCurrentSession } from "@/lib/admin-org-session";
import { isSessionAdmin } from "@/shared/auth/session-user-id";

/**
 * Ensures an authenticated admin/staff user has explicitly confirmed an active
 * organization for the current browser session before entering the admin shell.
 *
 * - Single-org staff are auto-entered seamlessly by `/select-organization`.
 * - Multi-org staff choose their active workspace once per sign-in session.
 * - Platform admins creating their first organization (`/organizations/*`) are
 *   allowed through so they never hit a redirect loop when 0 organizations exist.
 */
export function RequireSelectedOrganization({
  children,
}: {
  children: ReactNode;
}) {
  const location = useLocation();
  const session = readSessionFromCookies();

  // Temporary unauthenticated bypass routes (e.g. /workspace) have no session user.
  if (!session?.accessToken || !session.user) {
    return <>{children}</>;
  }

  // Allow platform admins to create/manage organizations even before one exists.
  if (isSessionAdmin() && location.pathname.startsWith("/organizations")) {
    return <>{children}</>;
  }

  if (!hasConfirmedAdminOrgForCurrentSession()) {
    const nextPath = `${location.pathname}${location.search}${location.hash}`;
    const qs = new URLSearchParams();
    if (nextPath && nextPath !== "/" && nextPath !== "/home") {
      qs.set("next", nextPath);
    }
    const target = qs.toString()
      ? `/select-organization?${qs.toString()}`
      : "/select-organization";
    return <Navigate to={target} replace />;
  }

  return <>{children}</>;
}

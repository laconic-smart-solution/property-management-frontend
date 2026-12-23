import { useEffect } from "react";
import { useAuthStore } from "@repo/auth-ui";
import { clearAdminOrgSessionConfirmation } from "@/lib/admin-org-session";

/**
 * Clears the per-session organization confirmation whenever the user is not
 * authenticated, ensuring every fresh admin sign-in goes through the
 * Organization Selector (for multi-org staff) without touching @repo/auth-ui.
 */
export function AdminOrgSessionSync() {
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    if (isHydrated && !isAuthenticated) {
      clearAdminOrgSessionConfirmation();
    }
  }, [isHydrated, isAuthenticated]);

  return null;
}

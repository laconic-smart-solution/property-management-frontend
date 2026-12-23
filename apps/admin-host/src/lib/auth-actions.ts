import { clearAuthCookies } from "@repo/auth-shared";
import { clearAdminOrgSessionConfirmation } from "@/lib/admin-org-session";

export function signOutAndRedirect(): void {
  clearAdminOrgSessionConfirmation();
  clearAuthCookies();
  window.location.href = "/logout";
}

import { clearAuthCookies } from "@repo/auth-shared";

export function signOutAndRedirect(): void {
  clearAuthCookies();
  window.location.href = "/logout";
}

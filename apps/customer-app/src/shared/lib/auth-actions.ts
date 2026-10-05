import { clearAuthCookies } from "@repo/auth-shared";

/** Full URL to return to after signing in (current page, or a given path on this origin). */
export function buildCustomerReturnUrl(pathnameAndSearch?: string): string {
  if (typeof window === "undefined") return "/";
  const path = pathnameAndSearch ?? `${window.location.pathname}${window.location.search}`;
  return `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export function customerSignInUrl(returnUrl?: string): string {
  const target = returnUrl ?? buildCustomerReturnUrl();
  return `/login?returnUrl=${encodeURIComponent(target)}`;
}

export function customerSignUpUrl(returnUrl?: string): string {
  const target = returnUrl ?? buildCustomerReturnUrl();
  return `/sign-up?returnUrl=${encodeURIComponent(target)}`;
}

export function signOutAndRedirect(): void {
  clearAuthCookies();
  if (typeof window === "undefined") return;
  window.location.href = "/logout";
}

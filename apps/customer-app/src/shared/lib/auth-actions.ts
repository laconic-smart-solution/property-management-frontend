import { clearAuthCookies } from "@repo/auth-shared";

/** First URL segment for org-scoped customer routes (`/my-org/dashboard` → `my-org`). Root `/` has none. */
export function parseCustomerOrganizationCodeFromPath(pathname: string): string | null {
  const p = pathname.split("?")[0] ?? "";
  const seg = p.split("/").filter(Boolean)[0];
  return seg ?? null;
}

/** Full URL to return to after signing in (current page, or a given path on this origin). */
export function buildCustomerReturnUrl(pathnameAndSearch?: string): string {
  if (typeof window === "undefined") return "/";
  const path = pathnameAndSearch ?? `${window.location.pathname}${window.location.search}`;
  return `${window.location.origin}${path.startsWith("/") ? path : `/${path}`}`;
}

export function customerSignInUrl(returnUrl?: string): string {
  const target = returnUrl ?? buildCustomerReturnUrl();
  const org =
    typeof window !== "undefined"
      ? parseCustomerOrganizationCodeFromPath(window.location.pathname)
      : null;
  const q = `returnUrl=${encodeURIComponent(target)}`;
  if (org) return `/${org}/login?${q}`;
  return `/login?${q}`;
}

export function customerSignUpUrl(returnUrl?: string): string {
  const target = returnUrl ?? buildCustomerReturnUrl();
  const org =
    typeof window !== "undefined"
      ? parseCustomerOrganizationCodeFromPath(window.location.pathname)
      : null;
  const q = `returnUrl=${encodeURIComponent(target)}`;
  if (org) return `/${org}/sign-up?${q}`;
  return `/sign-up?${q}`;
}

export function signOutAndRedirect(): void {
  clearAuthCookies();
  if (typeof window === "undefined") return;
  const org = parseCustomerOrganizationCodeFromPath(window.location.pathname);
  window.location.href = org ? `/${org}/logout` : "/";
}

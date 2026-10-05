import {
  isTrustedReturnUrl,
  returnUrlAllowedForRole,
  type AuthUser,
} from "@repo/auth-shared";
import {
  adminOrigin,
  customerOrigin,
  getTrustedReturnOrigins,
} from "./env";

export function resolvePostLoginRedirect(
  user: AuthUser,
  returnUrl: string | null,
  options?: { orgCode?: string },
): string {
  const trusted = getTrustedReturnOrigins();
  const admin = adminOrigin();
  const customer = customerOrigin();

  if (
    returnUrl &&
    isTrustedReturnUrl(returnUrl, trusted) &&
    returnUrlAllowedForRole(returnUrl, user.role, admin, customer)
  ) {
    return returnUrl;
  }

  if (user.role === "customer") {
    // Prefer legacy org-prefixed dashboard when an org code is still present
    // (old deep links); otherwise use the platform-wide /dashboard route.
    const path = options?.orgCode
      ? `/${encodeURIComponent(options.orgCode)}/dashboard`
      : "/dashboard";
    const customerBase = customer;
    if (customerBase) {
      try {
        const origin = new URL(customerBase).origin;
        if (typeof window === "undefined" || origin !== window.location.origin) {
          return `${origin}${path}`;
        }
      } catch {
        /* fall through */
      }
    }
    return path;
  }

  if (!options?.orgCode) {
    return "/home";
  }

  return `/${encodeURIComponent(options.orgCode)}`;
}

/** React Router `navigate()` only accepts in-app paths, not absolute URLs. */
export function applyAuthRedirect(
  dest: string,
  navigate: (to: string, opts?: { replace?: boolean }) => void,
  options?: { replace?: boolean },
) {
  if (/^https?:\/\//i.test(dest)) {
    try {
      const url = new URL(dest);
      if (typeof window !== "undefined" && url.origin === window.location.origin) {
        navigate(`${url.pathname}${url.search}${url.hash}`, {
          replace: options?.replace,
        });
        return;
      }
    } catch {
      /* fall through */
    }
    window.location.assign(dest);
    return;
  }
  navigate(dest, { replace: options?.replace });
}

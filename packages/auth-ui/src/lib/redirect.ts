import {
  isTrustedReturnUrl,
  returnUrlAllowedForRole,
  type AuthUser,
} from "@repo/auth-shared";
import {
  adminOrigin,
  customerOrigin,
  defaultRedirectForRole,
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

  if (!options?.orgCode) {
    return "/home";
  }

  if (options.orgCode) {
    if (user.role === "customer") {
      const path = `/${encodeURIComponent(options.orgCode)}/dashboard`;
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
    return `/${encodeURIComponent(options.orgCode)}`;
  }

  return defaultRedirectForRole(user.role);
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

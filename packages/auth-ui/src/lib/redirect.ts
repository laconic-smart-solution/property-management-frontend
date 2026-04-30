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

  if (!options?.orgCode) {
    return (window.location.href = "/home");
  }

  if (
    returnUrl &&
    isTrustedReturnUrl(returnUrl, trusted) &&
    returnUrlAllowedForRole(returnUrl, user.role, admin, customer)
  ) {
    return returnUrl;
  }

  if (user.role === "customer" && options?.orgCode) {
    const path = `/${encodeURIComponent(options.orgCode)}/dashboard`;
    const customerBase = customer;
    if (customerBase) {
      try {
        const origin = new URL(customerBase).origin;
        return `${origin}${path}`;
      } catch {
        /* fall through */
      }
    }
    if (typeof window !== "undefined") {
      return `${window.location.origin}${path}`;
    }
    return path;
  }

  return defaultRedirectForRole(user.role);
}

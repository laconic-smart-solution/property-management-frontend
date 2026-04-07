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

  return defaultRedirectForRole(user.role);
}

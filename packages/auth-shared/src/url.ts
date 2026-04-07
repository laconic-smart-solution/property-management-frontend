/**
 * Returns true when `returnUrl` is an http(s) URL whose origin is in `trustedOrigins`.
 * Prevents open redirects to arbitrary domains after login.
 */
export function isTrustedReturnUrl(
  returnUrl: string,
  trustedOrigins: readonly string[],
): boolean {
  const trimmed = returnUrl.trim();
  if (!trimmed) return false;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    return trustedOrigins.some((origin) => origin === u.origin);
  } catch {
    return false;
  }
}

/** Admin-only areas should not be opened with a customer session (and vice versa). */
export function returnUrlAllowedForRole(
  returnUrl: string,
  role: "admin" | "customer",
  adminOrigin: string,
  customerOrigin: string,
): boolean {
  try {
    const u = new URL(returnUrl);
    if (role === "admin" && u.origin === customerOrigin) {
      return false;
    }
    if (role === "customer" && u.origin === adminOrigin) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

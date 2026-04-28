import type { AuthSession } from "@repo/auth-shared";

export function decodeJwtSub(accessToken: string | undefined): string {
  const token = String(accessToken ?? "").trim();
  if (!token) return "";

  const parts = token.split(".");
  if (parts.length < 2) return "";

  try {
    const base64 = parts[1]!.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    const payload = JSON.parse(json) as { sub?: unknown };
    return typeof payload.sub === "string" ? payload.sub.trim() : "";
  } catch {
    return "";
  }
}

export function resolveAuthServerUserId(session: AuthSession | null): string {
  const fromToken = decodeJwtSub(session?.accessToken);
  if (fromToken) return fromToken;
  return String(session?.user?.id ?? "").trim();
}

/**
 * App user id (integer) for filters like `ServiceContractFilter.customerUserId`.
 * Uses `session.user.id` from `/users/auth/...` — not JWT `sub` (often a Keycloak UUID).
 */
export function resolveCustomerNumericUserId(
  session: AuthSession | null,
): number | null {
  const raw = String(session?.user?.id ?? "").trim();
  if (!raw) return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return null;
  return n;
}

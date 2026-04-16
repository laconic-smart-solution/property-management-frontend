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

import { readSessionFromCookies } from "@repo/auth-shared";

/** Lily numeric user id from the admin session (`/auth/me` id), or null if missing/invalid. */
export function getSessionUserNumericId(): number | null {
  const raw = readSessionFromCookies()?.user?.id?.trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

/** Admin shell users with `role: "admin"` (see {@link AuthUser.role}). */
export function isSessionAdmin(): boolean {
  return readSessionFromCookies()?.user?.role === "admin";
}

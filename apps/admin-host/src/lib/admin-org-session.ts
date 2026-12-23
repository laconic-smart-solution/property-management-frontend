import { readOrganizationIdFromCookie, readSessionFromCookies } from "@repo/auth-shared";

const ORG_SESSION_CONFIRMED_KEY = "admin_org_confirmed_v1";
const LAST_USED_ORG_KEY_PREFIX = "admin_last_used_org_v1:";

type ConfirmedOrgRecord = {
  userId: string;
  orgId: string;
};

function currentSessionUserId(): string | null {
  const id = readSessionFromCookies()?.user?.id?.trim();
  return id && id.length > 0 ? id : null;
}

export function markAdminOrgConfirmedForSession(orgId: string): void {
  const userId = currentSessionUserId();
  if (!userId || !orgId.trim()) return;
  try {
    const record: ConfirmedOrgRecord = { userId, orgId: orgId.trim() };
    sessionStorage.setItem(ORG_SESSION_CONFIRMED_KEY, JSON.stringify(record));
    localStorage.setItem(`${LAST_USED_ORG_KEY_PREFIX}${userId}`, orgId.trim());
  } catch {
    /* ignore storage quota / private mode errors */
  }
}

export function clearAdminOrgSessionConfirmation(): void {
  try {
    sessionStorage.removeItem(ORG_SESSION_CONFIRMED_KEY);
  } catch {
    /* ignore */
  }
}

export function hasConfirmedAdminOrgForCurrentSession(): boolean {
  const userId = currentSessionUserId();
  const cookieOrgId = readOrganizationIdFromCookie()?.trim();
  if (!userId || !cookieOrgId) return false;
  try {
    const raw = sessionStorage.getItem(ORG_SESSION_CONFIRMED_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as Partial<ConfirmedOrgRecord>;
    return parsed.userId === userId && parsed.orgId === cookieOrgId;
  } catch {
    return false;
  }
}

export function readLastUsedAdminOrgId(): string | null {
  const userId = currentSessionUserId();
  if (!userId) return null;
  try {
    const v = localStorage.getItem(`${LAST_USED_ORG_KEY_PREFIX}${userId}`)?.trim();
    return v && /^\d+$/.test(v) ? v : null;
  } catch {
    return null;
  }
}

export function sanitizePostOrgSelectPath(rawNext: string | null): string {
  if (!rawNext) return "/home";
  const trimmed = rawNext.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/home";
  if (
    trimmed === "/" ||
    trimmed.startsWith("/select-organization") ||
    trimmed.startsWith("/login") ||
    trimmed.startsWith("/logout")
  ) {
    return "/home";
  }
  return trimmed;
}

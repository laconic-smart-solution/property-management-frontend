import Cookies from "js-cookie";
import {
  AUTH_COOKIE_ACCESS,
  AUTH_COOKIE_ORGANIZATION_ID,
  AUTH_COOKIE_REFRESH,
  AUTH_COOKIE_USER,
} from "./constants";
import type { AuthSession, AuthUser } from "./types";

export type CookieAttributeOptions = Cookies.CookieAttributes;

const defaultCookieOptions: Cookies.CookieAttributes = {
  sameSite: "lax",
  secure: typeof window !== "undefined" && window.location.protocol === "https:",
  expires: 7,
};

function parseUser(raw: string | undefined): AuthUser | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function getAccessToken(): string | undefined {
  return Cookies.get(AUTH_COOKIE_ACCESS);
}

export function getRefreshToken(): string | undefined {
  return Cookies.get(AUTH_COOKIE_REFRESH);
}

export function readSessionFromCookies(): AuthSession | null {
  const accessToken = Cookies.get(AUTH_COOKIE_ACCESS);
  const user = parseUser(Cookies.get(AUTH_COOKIE_USER));
  if (!accessToken || !user) return null;
  const refreshToken = Cookies.get(AUTH_COOKIE_REFRESH);
  return {
    accessToken,
    refreshToken: refreshToken || undefined,
    user,
  };
}

export function writeAuthSession(
  session: AuthSession,
  options: CookieAttributeOptions = {},
): void {
  const opts = { ...defaultCookieOptions, ...options };
  Cookies.set(AUTH_COOKIE_ACCESS, session.accessToken, opts);
  Cookies.set(AUTH_COOKIE_USER, JSON.stringify(session.user), opts);
  if (session.refreshToken) {
    Cookies.set(AUTH_COOKIE_REFRESH, session.refreshToken, opts);
  } else {
    Cookies.remove(AUTH_COOKIE_REFRESH, { path: opts.path ?? "/" });
  }
}

export function readOrganizationIdFromCookie(): string | undefined {
  return Cookies.get(AUTH_COOKIE_ORGANIZATION_ID);
}

export function writeOrganizationIdToCookie(
  id: string,
  options: CookieAttributeOptions = {},
): void {
  const opts = { ...defaultCookieOptions, ...options };
  Cookies.set(AUTH_COOKIE_ORGANIZATION_ID, id, opts);
}

export function clearOrganizationIdCookie(path = "/"): void {
  Cookies.remove(AUTH_COOKIE_ORGANIZATION_ID, { path });
}

export function clearAuthCookies(path = "/"): void {
  Cookies.remove(AUTH_COOKIE_ACCESS, { path });
  Cookies.remove(AUTH_COOKIE_REFRESH, { path });
  Cookies.remove(AUTH_COOKIE_USER, { path });
  Cookies.remove(AUTH_COOKIE_ORGANIZATION_ID, { path });
}

export function isAuthenticatedFromCookies(): boolean {
  return readSessionFromCookies() !== null;
}

/// <reference types="vite/client" />

export {};

declare global {
  interface ImportMetaEnv {
    readonly VITE_BASE_URL?: string;
    readonly VITE_PRTY_API_BASE_URL?: string;
    readonly VITE_APP_API_BASE_URL?: string;
    /** Preferred auth / SSO API base (falls back to `baseURL` when unset). */
    readonly VITE_AUTH_SERVER_URL?: string;
    /** Legacy alias for auth API base. */
    readonly VITE_AUTH_API_URL?: string;
  }
}

/**
 * Shared client-side env (Vite-injected). Import only from code bundled by Vite.
 *
 * Resolution: `VITE_BASE_URL` → `VITE_PRTY_API_BASE_URL` → `VITE_APP_API_BASE_URL`.
 * Use an origin only (no trailing slash, no `/api/prty/v1` suffix).
 */

function normalizeBaseUrl(raw: string): string {
  return String(raw).trim().replace(/\/$/, "");
}

const raw =
  import.meta.env.VITE_BASE_URL ??
  import.meta.env.VITE_PRTY_API_BASE_URL ??
  import.meta.env.VITE_APP_API_BASE_URL ??
  "";

/** API / app origin (no trailing slash). */
export const baseURL = normalizeBaseUrl(raw);

/** Same as `baseURL`; prty axios uses `${prtyApiOrigin}/api/prty/v1`. */
export const prtyApiOrigin = baseURL;

const rawAuth =
  import.meta.env.VITE_AUTH_SERVER_URL || import.meta.env.VITE_AUTH_API_URL || "";

/**
 * Auth / SSO API base (no trailing slash). Matches `VITE_AUTH_SERVER_URL` →
 * `VITE_AUTH_API_URL` → otherwise same as {@link baseURL}.
 */
export const authServerURL = rawAuth.trim()
  ? normalizeBaseUrl(rawAuth)
  : baseURL;

export const appEnv = {
  baseURL,
  prtyApiOrigin,
  authServerURL,
  dev: import.meta.env.DEV,
  mode: import.meta.env.MODE,
  prod: import.meta.env.PROD,
} as const;

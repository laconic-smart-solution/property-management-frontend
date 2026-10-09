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
    /** Bookings API origin (no trailing slash). Falls back to {@link baseURL} when unset. */
    readonly VITE_BOOKINGS_API_ORIGIN?: string;
    /** File/image service origin for `/api/v1/image/*`. Falls back to {@link baseURL}. */
    readonly VITE_FILE_API_ORIGIN?: string;
    /** Document metadata service origin for `/api/docu/v1/*`. Falls back to {@link baseURL}. */
    readonly VITE_DOCU_API_ORIGIN?: string;
    /** Lily backend origin for `/api/v1/billing/*`, etc. Falls back to {@link baseURL}. */
    readonly VITE_LILY_API_ORIGIN?: string;
  }
}

/**
 * Shared client-side env (Vite-injected). Import only from code bundled by Vite.
 *
 * Resolution: `VITE_BASE_URL` → `VITE_PRTY_API_BASE_URL` → `VITE_APP_API_BASE_URL`.
 * Use an origin only (no trailing slash, no `/api/prty/v1` suffix).
 */

function normalizeBaseUrl(raw: string): string {
  let url = String(raw).trim().replace(/\/$/, "");
  if (typeof window !== "undefined" && window.location?.hostname) {
    const currentHost = window.location.hostname;
    if (currentHost && currentHost !== "localhost" && currentHost !== "127.0.0.1") {
      url = url.replace("//localhost", `//${currentHost}`).replace("//127.0.0.1", `//${currentHost}`);
    }
  }
  return url;
}

const raw =
  import.meta.env.VITE_BASE_URL ??
  import.meta.env.VITE_PRTY_API_BASE_URL ??
  import.meta.env.VITE_APP_API_BASE_URL ??
  "";

/** API / app origin (no trailing slash). */
export const baseURL = normalizeBaseUrl(raw);

function defaultWebSocketUrl(httpBase: string): string {
  const base = normalizeBaseUrl(httpBase);
  if (!base) return "";
  if (base.startsWith("https://")) {
    return base.replace(/^https:\/\//, "wss://") + "/ws";
  }
  if (base.startsWith("http://")) {
    return base.replace(/^http:\/\//, "ws://") + "/ws";
  }
  return "";
}

const rawWs = import.meta.env.VITE_WEBSOCKET_SERVER_URL;
export const websocketServerURL =
  rawWs && rawWs.trim() ? rawWs.trim() : defaultWebSocketUrl(baseURL);

/** Same as `baseURL`; prty axios uses `${prtyApiOrigin}/api/prty/v1`. */
export const prtyApiOrigin = baseURL;

const rawBookings = import.meta.env.VITE_BOOKINGS_API_ORIGIN ?? "";

/** Bookings service origin (no trailing slash). Uses `VITE_BOOKINGS_API_ORIGIN` or {@link baseURL}. */
export const bookingsApiOrigin = rawBookings.trim()
  ? normalizeBaseUrl(rawBookings)
  : baseURL;

const rawFile = import.meta.env.VITE_FILE_API_ORIGIN ?? "";

/** Origin for `POST/GET …/api/v1/image/file` (no trailing slash). */
export const fileApiOrigin = rawFile.trim()
  ? normalizeBaseUrl(rawFile)
  : baseURL;

const rawDocu = import.meta.env.VITE_DOCU_API_ORIGIN ?? "";

/** Origin for document metadata `…/api/docu/v1/documents` (no trailing slash). */
export const docuApiOrigin = rawDocu.trim()
  ? normalizeBaseUrl(rawDocu)
  : baseURL;

const rawLily = import.meta.env.VITE_LILY_API_ORIGIN ?? "";

/** Lily Spring Boot API (e.g. `http://localhost:8080`). Falls back to {@link baseURL}. */
export const lilyApiOrigin = rawLily.trim()
  ? normalizeBaseUrl(rawLily)
  : baseURL;

const rawAuth =
  import.meta.env.VITE_AUTH_SERVER_URL ||
  import.meta.env.VITE_AUTH_API_URL ||
  "";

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
  bookingsApiOrigin,
  fileApiOrigin,
  docuApiOrigin,
  lilyApiOrigin,
  authServerURL,
  websocketServerURL,
  dev: import.meta.env.DEV,
  mode: import.meta.env.MODE,
  prod: import.meta.env.PROD,
} as const;

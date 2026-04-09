import {
  clearAuthCookies,
  getRefreshToken,
  readSessionFromCookies,
  writeAuthSession,
} from "@repo/auth-shared";
import { fetchNewTokensFromRefresh } from "./refresh-sso-tokens";
import { useAuthStore } from "../store/auth.store";

let inflight: Promise<string> | null = null;

const postRefreshListeners = new Set<(accessToken: string) => void>();

export function onAccessTokenRefreshed(
  listener: (accessToken: string) => void,
): () => void {
  postRefreshListeners.add(listener);
  return () => postRefreshListeners.delete(listener);
}

function notifyAccessTokenUpdated(accessToken: string): void {
  for (const fn of postRefreshListeners) {
    fn(accessToken);
  }
}

function isDemoRefreshToken(refreshToken: string): boolean {
  return (
    (import.meta.env.VITE_AUTH_MODE ?? "demo") !== "api" ||
    refreshToken.startsWith("demo_")
  );
}

/**
 * Single-flight refresh: concurrent 401s share one refresh call.
 * Updates cookies + Zustand; notifies listeners (e.g. prty/tnnt in-memory tokens).
 */
export function refreshAccessTokenOnce(): Promise<string> {
  if (!inflight) {
    inflight = (async () => {
      const refreshToken = getRefreshToken();

      if (!refreshToken) {
        throw new Error("NO_REFRESH_TOKEN");
      }
      console.log("refreshAccessTokenOnce");
      const session = readSessionFromCookies();

      if (!session?.user) {
        throw new Error("NO_SESSION");
      }
      const token = await fetchNewTokensFromRefresh(refreshToken);

      const next = {
        accessToken: token.access_token,
        refreshToken: token.refresh_token,
        user: session.user,
      };
      writeAuthSession(next);
      useAuthStore.getState().login(next);
      // notifyAccessTokenUpdated(token.access_token);
      return token.access_token;
    })().finally(() => {
      inflight = null;
    });
  }
  return inflight;
}

export function forceLogoutAndRedirect(loginPath: string): void {
  clearAuthCookies();
  useAuthStore.getState().logout();
  window.location.assign(loginPath);
}

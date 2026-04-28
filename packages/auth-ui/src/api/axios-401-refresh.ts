import {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  forceLogoutAndRedirect,
  onAccessTokenRefreshed,
  refreshAccessTokenOnce,
} from "./token-refresh-coordinator";

type RetryConfig = InternalAxiosRequestConfig & {
  _authRetry?: boolean;
  skipAuthRefresh?: boolean;
};

export type Attach401RefreshOptions = {
  /** Defaults to `/login`. Use a getter when login is nested (e.g. `/:orgCode/login`). */
  loginPath?: string | (() => string);
  /** Called whenever tokens rotate (in-memory Bearer on domain clients). */
  onAccessTokenUpdated?: (accessToken: string) => void;
  /** Return false to skip refresh+retry for this error. */
  shouldAttemptRefresh?: (error: AxiosError) => boolean;
};

/**
 * On auth-related errors: refresh access token once (shared mutex), retry the request,
 * handle banned (451) redirects, or redirect to login.
 */
export function attach401RefreshInterceptor(
  client: AxiosInstance,
  options?: Attach401RefreshOptions,
): void {
  const loginPathResolved = options?.loginPath ?? "/login";
  const resolveLoginPath = (): string =>
    typeof loginPathResolved === "function"
      ? loginPathResolved()
      : loginPathResolved;
  if (options?.onAccessTokenUpdated) {
    onAccessTokenRefreshed(options.onAccessTokenUpdated);
  }

  client.interceptors.response.use(
    (r: AxiosResponse) => r,
    async (error: AxiosError) => {
      /** Prefer `response.status`; some adapters/paths only set `error.status`. */
      const status = error.response?.status ?? error.status;
      const original = error.config as RetryConfig | undefined;

      // alert(status);

      if (!original || original._authRetry || original.skipAuthRefresh) {
        return Promise.reject(error);
      }

      // Match existing flow: treat 400/401 as token issues; 451 as banned user.
      if (status === 403) {
        window.history.back();
      }

      if (status === 451) {
        const bannedResponse = String(error.response?.data ?? "");
        const match = bannedResponse.match(/\d+/);
        const id = match?.[0];
        if (id) window.location.assign(`/banned/${id}`);
        return Promise.reject(error);
      }

      if (status !== 401) {
        return Promise.reject(error);
      }

      if (
        options?.shouldAttemptRefresh &&
        !options.shouldAttemptRefresh(error)
      ) {
        return Promise.reject(error);
      }

      // Never refresh-loop on refresh endpoint itself.
      const url = original.url ?? "";
      const isRefreshEndpoint =
        url.includes("/lcn-sso/auth/refresh") ||
        url.includes("/auth/users/refresh");

      if (isRefreshEndpoint) {
        forceLogoutAndRedirect(resolveLoginPath());
        return Promise.reject(error);
      }

      original._authRetry = true;
      try {
        const accessToken = await refreshAccessTokenOnce();

        original.headers = original.headers ?? {};
        (original.headers as Record<string, string>).Authorization =
          `Bearer ${accessToken}`;
        return client.request(original);
      } catch {
        forceLogoutAndRedirect(resolveLoginPath());
        return Promise.reject(error);
      }
    },
  );
}

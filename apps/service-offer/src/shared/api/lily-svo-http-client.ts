import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { AxiosError, type AxiosInstance } from "axios";

/**
 * Lily `/api/v1/*` client for service-offer app: bearer auth, org header, 401 → refresh + retry.
 */
let lilyApiAuthTokenOverride: string | null = null;

export const lilyApiClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1`,
  headers: {
    Accept: "application/json",
  },
});

lilyApiClient.interceptors.request.use((config) => {
  const token = lilyApiAuthTokenOverride ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(lilyApiClient);

attach401RefreshInterceptor(lilyApiClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyApiAuthTokenOverride = accessToken;
  },
});

/** JSON envelopes from Lily may return HTTP 200 with `success: false`. */
lilyApiClient.interceptors.response.use(
  (response) => {
    if (response.config.responseType === "blob") {
      return response;
    }
    const d = response.data as { success?: boolean; message?: string } | null | undefined;
    if (d && typeof d === "object" && "success" in d && d.success === false) {
      const msg = d.message ?? "Request failed";
      return Promise.reject(
        new AxiosError(msg, String(response.status), response.config, response.request, response),
      );
    }
    return response;
  },
  (error: unknown) => Promise.reject(error),
);

/** Optional in-memory token (same pattern as property-management `setPrtyAuthToken`). */
export function setLilyApiAuthToken(token: string | null) {
  lilyApiAuthTokenOverride = token;
}

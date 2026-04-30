import { getAccessToken } from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { AxiosError, type AxiosInstance } from "axios";

let lilyMainAuthToken: string | null = null;

/**
 * Lily `/api/v1/*` core routes (users, roles, …). No automatic `x-organization-id`;
 * pass it per request when operating on a specific org (e.g. newly created).
 */
export const lilyMainClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

lilyMainClient.interceptors.request.use((config) => {
  const token = lilyMainAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attach401RefreshInterceptor(lilyMainClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyMainAuthToken = accessToken;
  },
});

lilyMainClient.interceptors.response.use(
  (response) => {
    if (response.config.responseType === "blob") {
      return response;
    }
    const data = response.data as { success?: boolean; message?: string } | null | undefined;
    if (data && typeof data === "object" && data.success === false) {
      return Promise.reject(
        new AxiosError(
          data.message ?? "Request failed",
          String(response.status),
          response.config,
          response.request,
          response,
        ),
      );
    }
    return response;
  },
  (error: unknown) => Promise.reject(error),
);

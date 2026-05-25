import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { AxiosError, type AxiosInstance } from "axios";

let lilyBookingAuthToken: string | null = null;

/**
 * Lily `/api/v1/*` for org-scoped admin calls from the booking module (e.g. user search).
 */
export const lilyMainClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

lilyMainClient.interceptors.request.use((config) => {
  const token = lilyBookingAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(lilyMainClient);

attach401RefreshInterceptor(lilyMainClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyBookingAuthToken = accessToken;
  },
});

lilyMainClient.interceptors.response.use(
  (response) => {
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

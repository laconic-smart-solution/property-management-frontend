import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let lilyDashboardAuthToken: string | null = null;

/** Lily: `/api/v1/dashboard/*` (home stats, etc.). Sends `X-Organization-Id`. */
export const lilyDashboardClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1/dashboard`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

lilyDashboardClient.interceptors.request.use((config) => {
  const token = lilyDashboardAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(lilyDashboardClient);

attach401RefreshInterceptor(lilyDashboardClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyDashboardAuthToken = accessToken;
  },
});

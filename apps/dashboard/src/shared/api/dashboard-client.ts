import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let dashboardAuthToken: string | null = null;

/** Lily: `/api/v1/dashboard/*` (cards, charts). Sends `X-Organization-Id`. */
export const dashboardClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1/dashboard`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

dashboardClient.interceptors.request.use((config) => {
  const token = dashboardAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(dashboardClient);

attach401RefreshInterceptor(dashboardClient, {
  onAccessTokenUpdated: (accessToken) => {
    dashboardAuthToken = accessToken;
  },
});

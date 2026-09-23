import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let workspaceAuthToken: string | null = null;

/** Lily: `/api/v1/dashboard/*` (cards, charts). Sends `X-Organization-Id`. */
export const workspaceClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1/dashboard`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

workspaceClient.interceptors.request.use((config) => {
  const token = workspaceAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(workspaceClient);

attach401RefreshInterceptor(workspaceClient, {
  onAccessTokenUpdated: (accessToken) => {
    workspaceAuthToken = accessToken;
  },
});

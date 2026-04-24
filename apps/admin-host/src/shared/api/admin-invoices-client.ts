import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let adminInvoicesAuthToken: string | null = null;

/**
 * Main app invoice API: `/api/invoices/v1/*` (pageable, status patch).
 * Base origin is {@link appEnv.baseURL} (not Lily).
 */
export const adminInvoicesClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.baseURL}/api/invoices/v1`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

adminInvoicesClient.interceptors.request.use((config) => {
  const token = adminInvoicesAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(adminInvoicesClient);

attach401RefreshInterceptor(adminInvoicesClient, {
  onAccessTokenUpdated: (accessToken) => {
    adminInvoicesAuthToken = accessToken;
  },
});

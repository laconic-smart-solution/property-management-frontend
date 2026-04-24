import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let lilyBillingAuthToken: string | null = null;

/** Lily: `/api/v1/billing/*` (tax-invoices, etc.). */
export const lilyBillingClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin}/api/v1/billing`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

lilyBillingClient.interceptors.request.use((config) => {
  const token = lilyBillingAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(lilyBillingClient);

attach401RefreshInterceptor(lilyBillingClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyBillingAuthToken = accessToken;
  },
});

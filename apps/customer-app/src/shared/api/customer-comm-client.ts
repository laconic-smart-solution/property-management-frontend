import { getAccessToken } from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios from "axios";

import { attachCustomerOrganizationIdInterceptor } from "@customer-app/shared/lib/customer-org-header";

let customerCommAuthToken: string | null = null;

export const customerCommClient = axios.create({
  baseURL: `${appEnv.baseURL}/api/v1/comm`,
  headers: { "Content-Type": "application/json" },
});

customerCommClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

attachCustomerOrganizationIdInterceptor(customerCommClient);

attach401RefreshInterceptor(customerCommClient, {
  onAccessTokenUpdated: (accessToken) => {
    customerCommAuthToken = accessToken;
  },
});

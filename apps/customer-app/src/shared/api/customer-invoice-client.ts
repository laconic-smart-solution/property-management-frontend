import { getAccessToken } from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios from "axios";

import { attachCustomerOrganizationIdInterceptor } from "@customer-app/shared/lib/customer-org-header";

let customerInvoiceAuthToken: string | null = null;

export const customerInvoiceClient = axios.create({
  baseURL: `${appEnv.baseURL}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

customerInvoiceClient.interceptors.request.use((config) => {
  const token = customerInvoiceAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

attachCustomerOrganizationIdInterceptor(customerInvoiceClient);

attach401RefreshInterceptor(customerInvoiceClient, {
  onAccessTokenUpdated: (accessToken) => {
    customerInvoiceAuthToken = accessToken;
  },
});

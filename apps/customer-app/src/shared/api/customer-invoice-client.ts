import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios from "axios";

let customerInvoiceAuthToken: string | null = null;

export const customerInvoiceClient = axios.create({
  baseURL: `${appEnv.baseURL}/api/v1/invoices`,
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

attachOrganizationIdInterceptor(customerInvoiceClient);

attach401RefreshInterceptor(customerInvoiceClient, {
  onAccessTokenUpdated: (accessToken) => {
    customerInvoiceAuthToken = accessToken;
  },
});

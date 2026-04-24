import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios from "axios";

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

attachOrganizationIdInterceptor(customerCommClient);

attach401RefreshInterceptor(customerCommClient, {
  onAccessTokenUpdated: (accessToken) => {
    customerCommAuthToken = accessToken;
  },
});

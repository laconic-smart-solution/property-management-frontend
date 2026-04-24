import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { baseURL } from "@repo/config/public-env";
import axios from "axios";

let maintenanceAuthToken: string | null = null;

export const maintenanceClient = axios.create({
  baseURL: `${baseURL}/api/v1/tnnt`,
  headers: { "Content-Type": "application/json" },
});

maintenanceClient.interceptors.request.use((config) => {
  const token = maintenanceAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(maintenanceClient);

attach401RefreshInterceptor(maintenanceClient, {
  onAccessTokenUpdated: (accessToken) => {
    maintenanceAuthToken = accessToken;
  },
});

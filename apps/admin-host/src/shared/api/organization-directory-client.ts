import { getAccessToken } from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { baseURL } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let organizationDirectoryAuthToken: string | null = null;

/**
 * Main API v1 client without `x-organization-id`, used to list/create/update/delete
 * the organization directory (avoid chicken-and-egg with the org context header).
 */
export const organizationDirectoryClient: AxiosInstance = axios.create({
  baseURL: `${baseURL}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

organizationDirectoryClient.interceptors.request.use((config) => {
  const token = organizationDirectoryAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attach401RefreshInterceptor(organizationDirectoryClient, {
  onAccessTokenUpdated: (accessToken) => {
    organizationDirectoryAuthToken = accessToken;
  },
});

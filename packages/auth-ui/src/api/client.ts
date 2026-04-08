import axios from "axios";
import { appEnv } from "@repo/config/public-env";
import { getAccessToken, getRefreshToken } from "@repo/auth-shared";

export const authClient = axios.create({
  baseURL: appEnv.authServerURL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

export const apiClient = axios.create({
  baseURL: appEnv.baseURL,
  headers: { "Content-Type": "application/json" },
  withCredentials: true,
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

export function currentRefreshToken(): string | undefined {
  return getRefreshToken();
}

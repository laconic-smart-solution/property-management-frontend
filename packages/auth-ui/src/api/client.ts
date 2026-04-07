import axios from "axios";
import { baseURL } from "@repo/config/public-env";
import { getAccessToken, getRefreshToken } from "@repo/auth-shared";

function normalizedAuthBase(): string {
  const raw = import.meta.env.VITE_AUTH_API_URL;
  if (raw && raw.trim()) return raw.trim().replace(/\/$/, "");
  return baseURL;
}

export const authClient = axios.create({
  baseURL: normalizedAuthBase(),
  headers: { "Content-Type": "application/json" },
});

export const apiClient = axios.create({
  baseURL: normalizedAuthBase(),
  headers: { "Content-Type": "application/json" },
});

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

export function currentRefreshToken(): string | undefined {
  return getRefreshToken();
}


import axios from "axios";
import { baseURL } from "@repo/config/public-env";
import { getAccessToken, getRefreshToken } from "@repo/auth-shared";
import { attachOrganizationIdInterceptor } from "./attach-organization-id";

function normalizedApiBase(): string {
  const raw = import.meta.env.VITE_BASE_URL;
  if (raw && raw.trim()) {
    let url = raw.trim().replace(/\/$/, "");
    if (typeof window !== "undefined" && window.location?.hostname) {
      const currentHost = window.location.hostname;
      if (currentHost && currentHost !== "localhost" && currentHost !== "127.0.0.1") {
        url = url.replace("//localhost", `//${currentHost}`).replace("//127.0.0.1", `//${currentHost}`);
      }
    }
    return url;
  }
  return baseURL;
}

function normalizedAuthBase(): string {
  const raw =
    import.meta.env.VITE_AUTH_SERVER_URL || import.meta.env.VITE_AUTH_API_URL;
  if (raw && raw.trim()) return raw.trim().replace(/\/$/, "");
  return normalizedApiBase();
}

export const authClient = axios.create({
  baseURL: normalizedAuthBase(),
  headers: { "Content-Type": "application/json" },
  // withCredentials: true,
});

export const apiClient = axios.create({
  baseURL: normalizedApiBase(),
  headers: { "Content-Type": "application/json" },
  // withCredentials: true,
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

attachOrganizationIdInterceptor(apiClient);

export function currentRefreshToken(): string | undefined {
  return getRefreshToken();
}

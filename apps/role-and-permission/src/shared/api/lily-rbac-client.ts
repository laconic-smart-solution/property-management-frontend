import { getAccessToken } from "@repo/auth-shared";
import { baseURL } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

function lilyRbac404Hint(): string {
  return (
    "RBAC calls use VITE_BASE_URL as the API origin (`baseURL` in @repo/config). " +
    "A 404 means the Java process on that host/port is not this Lily build (stale jar, wrong app, or Lily not restarted). " +
    "From repo: `cd lily-backend && mvn spring-boot:run` (or rebuild your jar), then verify in a browser or curl: " +
    "GET …/api/v1/rbac/health should return success JSON."
  );
}

/**
 * Lily `/api/v1` client for roles, permissions, and modules (RBAC).
 * Uses {@link baseURL} from `VITE_BASE_URL` only (no separate Lily env var).
 */
export const lilyRbacClient: AxiosInstance = axios.create({
  baseURL: `${baseURL}/api/v1`,
  headers: { "Content-Type": "application/json" },
});

lilyRbacClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

lilyRbacClient.interceptors.response.use(
  (res) => res,
  (err: unknown) => {
    if (axios.isAxiosError(err) && err.response?.status === 404) {
      const api = `${baseURL}/api/v1`;
      err.message = `${String(err.message)} (${api}) — ${lilyRbac404Hint()}`;
    }
    return Promise.reject(err);
  },
);

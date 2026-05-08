import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { AxiosError, type AxiosInstance, type AxiosResponse } from "axios";

function isFailureEnvelope(data: unknown): boolean {
  if (!data || typeof data !== "object") return false;
  const s = (data as { success?: unknown }).success;
  return s === false || s === 0;
}

function rejectAsEnvelopeError(response: AxiosResponse): Promise<never> {
  const data = response.data as { message?: string };
  const err = new AxiosError(
    data.message ?? "Request failed",
    String(response.status),
    response.config,
    response.request,
    response,
  );
  return Promise.reject(err);
}

export const prtyOccupancyClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.prtyApiOrigin}/api/v1/prty`,
  headers: { "Content-Type": "application/json" },
});

prtyOccupancyClient.interceptors.response.use(
  (response) => {
    if (isFailureEnvelope(response.data)) {
      return rejectAsEnvelopeError(response);
    }
    return response;
  },
  (error: unknown) => Promise.reject(error),
);

let tokenOverride: string | null = null;

prtyOccupancyClient.interceptors.request.use((config) => {
  const token = tokenOverride ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(prtyOccupancyClient);

attach401RefreshInterceptor(prtyOccupancyClient, {
  onAccessTokenUpdated: (accessToken) => {
    tokenOverride = accessToken;
  },
});

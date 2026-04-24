import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";
import { extractApiErrorMessage } from "./extract-api-error-message";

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

export const prtyClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.prtyApiOrigin}/api/v1/prty`,
  headers: {
    "Content-Type": "application/json",
    "PMS-Time-Zone": Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
  },
});

prtyClient.interceptors.response.use(
  (response) => {
    if (isFailureEnvelope(response.data)) {
      return rejectAsEnvelopeError(response);
    }
    return response;
  },
  (error: unknown) => {
    if (error instanceof AxiosError && !axios.isCancel(error)) {
      error.message = extractApiErrorMessage(error);
    }
    return Promise.reject(error);
  },
);

let prtyAuthToken: string | null = null;

prtyClient.interceptors.request.use((config) => {
  const token = prtyAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(prtyClient);

attach401RefreshInterceptor(prtyClient, {
  onAccessTokenUpdated: (accessToken) => {
    prtyAuthToken = accessToken;
  },
});

/** Call when app auth is wired (same idea as lumi-skin `apiClient`). */
export function setPrtyAuthToken(token: string | null) {
  prtyAuthToken = token;
}

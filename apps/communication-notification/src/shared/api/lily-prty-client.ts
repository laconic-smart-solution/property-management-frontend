import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { AxiosError, type AxiosInstance, type AxiosResponse } from "axios";
import { extractApiErrorMessage } from "@communication-notification/shared/api/extract-api-error-message";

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

export const lilyPrtyClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.baseURL}/api/v1`,
  headers: {
    "Content-Type": "application/json",
    "PMS-Time-Zone": Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC",
  },
});

lilyPrtyClient.interceptors.response.use(
  (response) =>
    isFailureEnvelope(response.data)
      ? rejectAsEnvelopeError(response)
      : response,
  (error: unknown) => {
    if (error instanceof AxiosError && !axios.isCancel(error)) {
      error.message = extractApiErrorMessage(error);
    }
    return Promise.reject(error);
  },
);

let authToken: string | null = null;
lilyPrtyClient.interceptors.request.use((config) => {
  const token = authToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(lilyPrtyClient);
attach401RefreshInterceptor(lilyPrtyClient, {
  onAccessTokenUpdated: (accessToken) => {
    authToken = accessToken;
  },
});


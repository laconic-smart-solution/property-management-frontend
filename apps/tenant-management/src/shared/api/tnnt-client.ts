import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { baseURL } from "@repo/config/public-env";
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";
import { extractApiErrorMessage } from "@tenant-management/shared/api/extract-api-error-message";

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

export const tnntClient: AxiosInstance = axios.create({
  baseURL: `${baseURL}/api/v1/tnnt`,
  headers: { "Content-Type": "application/json" },
});

tnntClient.interceptors.response.use(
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

let tnntAuthToken: string | null = null;

tnntClient.interceptors.request.use((config) => {
  const token = tnntAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(tnntClient);

attach401RefreshInterceptor(tnntClient, {
  onAccessTokenUpdated: (accessToken) => {
    tnntAuthToken = accessToken;
  },
});

/** Call when app auth is wired (same pattern as prty-client `setPrtyAuthToken`). */
export function setTnntAuthToken(token: string | null) {
  tnntAuthToken = token;
}

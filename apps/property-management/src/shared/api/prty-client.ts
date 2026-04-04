import { prtyApiOrigin } from "@repo/config/public-env";
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";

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
  baseURL: `${prtyApiOrigin}/api/prty/v1`,
  headers: { "Content-Type": "application/json" },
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
  if (prtyAuthToken) {
    config.headers.Authorization = `Bearer ${prtyAuthToken}`;
  }
  return config;
});

/** Call when app auth is wired (same idea as lumi-skin `apiClient`). */
export function setPrtyAuthToken(token: string | null) {
  prtyAuthToken = token;
}

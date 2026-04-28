import { getAccessToken } from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { baseURL } from "@repo/config/public-env";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import axios, {
  AxiosError,
  type AxiosInstance,
  type AxiosResponse,
} from "axios";

import { attachCustomerOrganizationIdInterceptor } from "@customer-app/shared/lib/customer-org-header";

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

/** Standalone TNNT API client (same base path as tenant-management `tnntClient`). */
export const custTnntClient: AxiosInstance = axios.create({
  baseURL: `${baseURL}/api/v1/tnnt`,
  headers: { "Content-Type": "application/json" },
});

custTnntClient.interceptors.response.use(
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

let custTnntAuthToken: string | null = null;

custTnntClient.interceptors.request.use((config) => {
  const token = custTnntAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization =
      `Bearer ${token}`;
  }
  return config;
});

attachCustomerOrganizationIdInterceptor(custTnntClient);

attach401RefreshInterceptor(custTnntClient, {
  onAccessTokenUpdated: (accessToken) => {
    custTnntAuthToken = accessToken;
  },
});

export function setCustTnntAuthToken(token: string | null) {
  custTnntAuthToken = token;
}

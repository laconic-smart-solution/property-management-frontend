import {
  getAccessToken,
  readOrganizationIdFromCookie,
  X_ORGANIZATION_ID_HEADER,
} from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { AxiosError, type AxiosInstance } from "axios";

let lilyMeAuthToken: string | null = null;

/**
 * Lily `/api/v1/me/*` and similar org-scoped reads. Pass {@link X_ORGANIZATION_ID_HEADER} per request.
 */
export const lilyMeApiClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1`,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

lilyMeApiClient.interceptors.request.use((config) => {
  const token = lilyMeAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attach401RefreshInterceptor(lilyMeApiClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyMeAuthToken = accessToken;
  },
});

lilyMeApiClient.interceptors.response.use(
  (response) => {
    if (response.config.responseType === "blob") {
      return response;
    }
    const data = response.data as { success?: boolean; message?: string } | null | undefined;
    if (data && typeof data === "object" && data.success === false) {
      return Promise.reject(
        new AxiosError(
          data.message ?? "Request failed",
          String(response.status),
          response.config,
          response.request,
          response,
        ),
      );
    }
    return response;
  },
  (error: unknown) => Promise.reject(error),
);

export type EffectivePermissionsDto = {
  codes: string[];
};

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

/** `GET /me/effective-permissions` with org header from cookie. */
export async function fetchEffectivePermissionCodes(): Promise<string[]> {
  const raw = readOrganizationIdFromCookie();
  const orgId = raw?.trim();
  if (!orgId) {
    return [];
  }

  const res = await lilyMeApiClient.get<ApiEnvelope<EffectivePermissionsDto>>(
    "/me/effective-permissions",
    {
      headers: {
        [X_ORGANIZATION_ID_HEADER]: orgId,
      },
    },
  );

  const list = res.data.data?.codes;
  return Array.isArray(list) ? list : [];
}

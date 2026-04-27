import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { AxiosError, type AxiosInstance } from "axios";

let lilyAuthToken: string | null = null;

export const lilyClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1`,
  headers: {
    Accept: "application/json",
  },
});

lilyClient.interceptors.request.use((config) => {
  const token = lilyAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(lilyClient);

attach401RefreshInterceptor(lilyClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyAuthToken = accessToken;
  },
});

lilyClient.interceptors.response.use(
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

export function setLilyAuthToken(token: string | null) {
  lilyAuthToken = token;
}


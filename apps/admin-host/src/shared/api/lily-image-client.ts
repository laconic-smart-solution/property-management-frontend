import { getAccessToken } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let lilyImageAuthToken: string | null = null;

export const lilyImageClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.lilyApiOrigin}/api/v1`,
  headers: { Accept: "application/json" },
});

lilyImageClient.interceptors.request.use((config) => {
  const token = lilyImageAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});

attachOrganizationIdInterceptor(lilyImageClient);

attach401RefreshInterceptor(lilyImageClient, {
  onAccessTokenUpdated: (accessToken) => {
    lilyImageAuthToken = accessToken;
  },
});

/**
 * Make `data.fileUrl` from `POST /image/file` usable in the browser (`<img src>`), matching OpenAPI
 * {@link ImageFileUploadResponse} (may be absolute, host-less with port, or path-only).
 */
export function normalizeLilyImageFileUrl(fileUrl: string): string {
  const t = fileUrl.trim();
  if (!t) {
    return t;
  }
  if (/^https?:\/\//i.test(t)) {
    return t;
  }
  const withPort = t.match(/^(\d{2,5})(\/.+)/);
  if (withPort) {
    const origin = (appEnv.fileApiOrigin || appEnv.lilyApiOrigin).replace(/\/$/, "");
    try {
      const u = new URL(origin.includes("://") ? origin : `http://${origin}`);
      return `${u.protocol}//${u.hostname}:${withPort[1]}${withPort[2]}`;
    } catch {
      return t;
    }
  }
  if (t.startsWith("/")) {
    return `${(appEnv.fileApiOrigin || appEnv.lilyApiOrigin).replace(/\/$/, "")}${t}`;
  }
  return t;
}

/** File-service folder for user profile authorized-signature images. */
export const USER_PROFILE_E_SIGN_FOLDER = "user-profile/e-sign";

type LilyImageEnvelope<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data?: T;
};

type ImageFileUploadResponse = {
  fileUrl?: string;
  relativePath?: string;
};

/**
 * `POST /api/v1/image/file` on the local Lily API. Stores `relativePath` for file-service download.
 */
export async function uploadLilyImageFile(
  file: File,
  folderPath?: string,
): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const path = folderPath?.trim()
    ? `?folderPath=${encodeURIComponent(folderPath)}`
    : "";
  const res = await lilyImageClient.post<LilyImageEnvelope<ImageFileUploadResponse>>(
    `/image/file${path}`,
    form,
    { headers: { "Content-Type": "multipart/form-data" } },
  );
  const relativePath = res.data.data?.relativePath?.trim().replace(/^\/+/, "");
  if (relativePath) {
    return relativePath;
  }
  const raw = res.data.data?.fileUrl?.trim();
  if (!raw) {
    throw new Error(res.data.message || "Image upload did not return a file URL");
  }
  return normalizeLilyImageFileUrl(raw);
}

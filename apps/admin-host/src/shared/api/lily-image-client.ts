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
 * `POST /api/v1/image/file` — returns `fileUrl` for storing on tax-invoice image-note rows.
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
  const url = res.data.data?.fileUrl?.trim();
  if (!url) {
    throw new Error(res.data.message || "Image upload did not return a file URL");
  }
  return url;
}

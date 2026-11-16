import { getAccessToken } from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

let customerImageAuthToken: string | null = null;

const imageApiOrigin = (appEnv.fileApiOrigin || appEnv.baseURL).replace(/\/$/, "");

export const customerLilyImageClient: AxiosInstance = axios.create({
  baseURL: `${appEnv.baseURL}/api/v1`,
  headers: { Accept: "application/json" },
});

customerLilyImageClient.interceptors.request.use((config) => {
  const token = customerImageAuthToken ?? getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>).Authorization = `Bearer ${token}`;
  }
  return config;
});attach401RefreshInterceptor(customerLilyImageClient, {
  onAccessTokenUpdated: (accessToken) => {
    customerImageAuthToken = accessToken;
  },
});

export function normalizeCustomerLilyImageFileUrl(fileUrl: string): string {
  const t = fileUrl.trim();
  if (!t) return t;
  if (/^https?:\/\//i.test(t)) return t;
  const withPort = t.match(/^(\d{2,5})(\/.+)/);
  if (withPort) {
    const origin = imageApiOrigin.replace(/\/$/, "");
    try {
      const u = new URL(origin.includes("://") ? origin : `http://${origin}`);
      return `${u.protocol}//${u.hostname}:${withPort[1]}${withPort[2]}`;
    } catch {
      return t;
    }
  }
  if (t.startsWith("/")) {
    return `${imageApiOrigin}${t}`;
  }
  return t;
}

type LilyImageEnvelope<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

type ImageFileUploadResponse = {
  fileUrl?: string;
  relativePath?: string;
};

/** `POST /api/v1/image/file` — returns stored relativePath for file-service download. */
export async function uploadCustomerLilyImageFile(
  file: File,
  folderPath = "tax-invoice-payments",
): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const path = folderPath?.trim()
    ? `?folderPath=${encodeURIComponent(folderPath)}`
    : "";
  const res = await customerLilyImageClient.post<LilyImageEnvelope<ImageFileUploadResponse>>(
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
  return normalizeCustomerLilyImageFileUrl(raw);
}

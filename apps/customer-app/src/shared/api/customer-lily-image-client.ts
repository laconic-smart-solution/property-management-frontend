import { getAccessToken } from "@repo/auth-shared";
import { attach401RefreshInterceptor } from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";

import { attachCustomerOrganizationIdInterceptor } from "@customer-app/shared/lib/customer-org-header";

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
});

attachCustomerOrganizationIdInterceptor(customerLilyImageClient);

attach401RefreshInterceptor(customerLilyImageClient, {
  onAccessTokenUpdated: (accessToken) => {
    customerImageAuthToken = accessToken;
  },
});

type LilyImageEnvelope<T> = {
  success: boolean;
  message?: string;
  data?: T;
};

type ImageFileUploadResponse = {
  fileUrl?: string;
};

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

/** `POST /api/v1/image/file` — returns stored URL for tax-invoice payment proof. */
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
  const raw = res.data.data?.fileUrl?.trim();
  if (!raw) {
    throw new Error(res.data.message || "Image upload did not return a file URL");
  }
  return normalizeCustomerLilyImageFileUrl(raw);
}

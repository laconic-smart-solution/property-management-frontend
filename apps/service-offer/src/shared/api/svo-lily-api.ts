import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";

const base = () => `${appEnv.lilyApiOrigin}/api/v1/svo/service-offers`;

/**
 * file-service / Lily sometimes returns a host-less `fileUrl` like
 * `4001/api/file/v1/file?relativePath=...`. Build a full http(s) URL for storage and download.
 */
function normalizeFileServiceFileUrl(fileUrl: string): string {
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

const imageFileUrl = (folderPath?: string) => {
  const u = new URL(`${appEnv.lilyApiOrigin}/api/v1/image/file`);
  if (folderPath?.trim()) {
    u.searchParams.set("folderPath", folderPath.trim());
  }
  return u.toString();
};

/** Upload one file to Lily; returns `fileUrl` for use in `ServiceOfferCreateByUrlRequest`. */
export async function lilyUploadToImageApi(file: File, folderPath?: string): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const res = await fetch(imageFileUrl(folderPath), {
    method: "POST",
    headers: await authHeaders(false),
    body: form,
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  const envelope = (await res.json()) as LilySvoApiResponse<LilyImageFileUpload>;
  if (!envelope.success || !envelope.data) {
    throw new Error(envelope.message ?? "Upload failed");
  }
  const url = envelope.data.fileUrl?.trim();
  if (!url) {
    throw new Error("Upload did not return fileUrl");
  }
  return normalizeFileServiceFileUrl(url);
}

export type LilySvoApiResponse<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: LilySvoPageMeta | null;
};

export type LilySvoPageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type LilySvoBillingCycle = "ONE_TIME" | "MONTHLY" | "ANNUAL";
export type LilySvoPaymentStructure = "FULL" | "SPLIT_70_30" | "SPLIT_50_50" | "CUSTOM";
export type LilySvoStatus = "ACTIVE" | "INACTIVE";

export type LilySvoFileMeta = {
  fileName: string;
  mimeType: string;
  size: number;
  fileUrl?: string | null;
};

export type LilySvoLinkedFileMeta = {
  id: number;
  fileName: string;
  mimeType: string;
  size: number;
  fileUrl?: string | null;
};

/** Lily `ImageFileUploadDto` in `ApiResponse` after POST /api/v1/image/file. */
export type LilyImageFileUpload = {
  originalFileName?: string | null;
  storedFileName?: string | null;
  relativePath?: string | null;
  fileUrl?: string | null;
};

export type LilySvoServiceOfferDetail = {
  id: number;
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: LilySvoBillingCycle;
  paymentStructure: LilySvoPaymentStructure;
  customSplitNotes: string | null;
  unitOfMeasurement: string;
  description: string;
  minimumContractPeriod: string | null;
  internalNotes: string | null;
  status: LilySvoStatus;
  agreement: LilySvoFileMeta;
  linkedDocuments: LilySvoLinkedFileMeta[];
  createdAt: string;
  updatedAt: string;
};

export type LilySvoServiceOfferListItem = {
  id: number;
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: LilySvoBillingCycle;
  paymentStructure: LilySvoPaymentStructure;
  status: LilySvoStatus;
  agreementFileName: string;
  description: string;
  unitOfMeasurement: string;
  updatedAt: string;
};

export type LilySvoListPageableBody = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: {
    serviceName?: string;
    serviceCode?: string;
    status?: LilySvoStatus;
  };
};

async function authHeaders(json: boolean): Promise<HeadersInit> {
  const h: Record<string, string> = { Accept: "application/json" };
  if (json) {
    h["Content-Type"] = "application/json";
  }
  const t = getAccessToken();
  if (t) {
    h.Authorization = `Bearer ${t}`;
  }
  return h;
}

async function readErrorMessage(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { message?: string };
    return j.message ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

export async function svoPageable(
  body: LilySvoListPageableBody,
): Promise<{ items: LilySvoServiceOfferListItem[]; meta: LilySvoPageMeta | null }> {
  const res = await fetch(`${base()}/pageable`, {
    method: "POST",
    headers: await authHeaders(true),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  const envelope = (await res.json()) as LilySvoApiResponse<LilySvoServiceOfferListItem[]>;
  if (!envelope.success || envelope.data == null) {
    throw new Error(envelope.message ?? "Request failed");
  }
  return { items: envelope.data, meta: envelope.meta ?? null };
}

export async function svoGetById(id: number): Promise<LilySvoServiceOfferDetail> {
  const res = await fetch(`${base()}/${id}`, {
    method: "GET",
    headers: await authHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  const envelope = (await res.json()) as LilySvoApiResponse<LilySvoServiceOfferDetail>;
  if (!envelope.success || envelope.data == null) {
    throw new Error(envelope.message ?? "Request failed");
  }
  return envelope.data;
}

export type SvoCreateByUrlBody = {
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: LilySvoBillingCycle;
  paymentStructure: LilySvoPaymentStructure;
  customSplitNotes: string | null;
  unitOfMeasurement: string;
  description: string;
  minimumContractPeriod: string | null;
  internalNotes: string | null;
  status: LilySvoStatus;
  agreementFileUrl: string;
  linkedFileUrls: string[];
};

/** Primary create: JSON body (agreement = URL from {@link lilyUploadToImageApi}). */
export async function svoCreateJson(body: SvoCreateByUrlBody): Promise<LilySvoServiceOfferDetail> {
  const res = await fetch(base(), {
    method: "POST",
    headers: await authHeaders(true),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  const envelope = (await res.json()) as LilySvoApiResponse<LilySvoServiceOfferDetail>;
  if (!envelope.success || envelope.data == null) {
    throw new Error(envelope.message ?? "Request failed");
  }
  return envelope.data;
}

export async function svoUpdateMultipart(id: number, form: FormData): Promise<LilySvoServiceOfferDetail> {
  const res = await fetch(`${base()}/${id}`, {
    method: "PUT",
    headers: await authHeaders(false),
    body: form,
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  const envelope = (await res.json()) as LilySvoApiResponse<LilySvoServiceOfferDetail>;
  if (!envelope.success || envelope.data == null) {
    throw new Error(envelope.message ?? "Request failed");
  }
  return envelope.data;
}

export async function svoDelete(id: number): Promise<void> {
  const res = await fetch(`${base()}/${id}`, {
    method: "DELETE",
    headers: await authHeaders(false),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
}

/** GET agreement bytes (uses same auth as API). */
export async function svoFetchAgreementBlob(serviceOfferId: number): Promise<Blob> {
  const headers = await authHeaders(false);
  const res = await fetch(`${base()}/${serviceOfferId}/agreement`, {
    method: "GET",
    headers,
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  return res.blob();
}

export async function svoFetchLinkedBlob(serviceOfferId: number, linkedId: number): Promise<Blob> {
  const headers = await authHeaders(false);
  const res = await fetch(`${base()}/${serviceOfferId}/linked/${linkedId}/file`, {
    method: "GET",
    headers,
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  return res.blob();
}

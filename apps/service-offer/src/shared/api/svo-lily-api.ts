import { appEnv } from "@repo/config/public-env";
import { AxiosError } from "axios";
import { lilyApiClient } from "@service-offer/shared/api/lily-svo-http-client";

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

export type LilySvoBillingCycle =
  | "ONE_TIME"
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMI_ANNUALLY"
  | "ANNUAL"
  | "CUSTOM";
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

export type LilySvoPaymentTerm = {
  id?: number;
  deliverables: string;
  paymentPercent: number;
};

export type LilySvoChargeType =
  | "RENT"
  | "SERVICE_FEE"
  | "UTILITY"
  | "FACILITY"
  | "ONE_TIME_SERVICE"
  | "RECURRING_SERVICE"
  | "PENALTY"
  | "DEPOSIT";

export type LilySvoPricingType = "FIXED" | "PER_UNIT" | "PER_USAGE";

export type LilySvoChargePaymentTiming =
  | "UPFRONT"
  | "START_OF_MONTH"
  | "MID_MONTH"
  | "END_OF_MONTH"
  | "ON_INVOICE"
  | "ON_DELIVERY"
  | "CUSTOM";

export type LilySvoServiceCharge = {
  id?: number;
  chargeName: string;
  chargeType: LilySvoChargeType;
  amount: number;
  pricingType: LilySvoPricingType;
  paymentTiming: LilySvoChargePaymentTiming;
  paymentTimingNote?: string | null;
  taxable: boolean;
  optional: boolean;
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
  agreement: LilySvoFileMeta | null;
  linkedDocuments: LilySvoLinkedFileMeta[];
  defaultPaymentTerms?: LilySvoPaymentTerm[] | null;
  charges?: LilySvoServiceCharge[] | null;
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

/** Matches Lily `ServiceOfferListPageRequest` / `POST .../service-offers/pageable`. */
export type LilySvoListPageableBody = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  /** Matches `ServiceOfferListPageFilter` — contains filters on name/code, optional status. */
  filter?: {
    serviceName?: string;
    serviceCode?: string;
    status?: LilySvoStatus;
  };
};

function axiosErrorMessage(e: unknown): string {
  if (e instanceof AxiosError) {
    return e.message || "Request failed";
  }
  if (e instanceof Error) return e.message;
  return "Unknown error";
}

/** Upload one file to Lily; returns `fileUrl` for use in `ServiceOfferCreateByUrlRequest`. */
export async function lilyUploadToImageApi(file: File, folderPath?: string): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  try {
    const res = await lilyApiClient.post<LilySvoApiResponse<LilyImageFileUpload>>(
      "/image/file",
      form,
      {
        params: folderPath?.trim() ? { folderPath: folderPath.trim() } : undefined,
      },
    );
    const envelope = res.data;
    if (!envelope.success || !envelope.data) {
      throw new Error(envelope.message ?? "Upload failed");
    }
    const url = envelope.data.fileUrl?.trim();
    if (!url) {
      throw new Error("Upload did not return fileUrl");
    }
    return normalizeFileServiceFileUrl(url);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function svoPageable(
  body: LilySvoListPageableBody,
): Promise<{ items: LilySvoServiceOfferListItem[]; meta: LilySvoPageMeta | null }> {
  try {
    const res = await lilyApiClient.post<LilySvoApiResponse<LilySvoServiceOfferListItem[]>>(
      "/svo/service-offers/pageable",
      {
        pageNumber: body.pageNumber ?? 1,
        pageSize: body.pageSize ?? 20,
        sortBy: body.sortBy ?? "updatedAt",
        sortOrder: body.sortOrder ?? "DESC",
        filter: body.filter ?? {},
      },
    );
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return { items: envelope.data, meta: envelope.meta ?? null };
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function svoGetById(id: number): Promise<LilySvoServiceOfferDetail> {
  try {
    const res = await lilyApiClient.get<LilySvoApiResponse<LilySvoServiceOfferDetail>>(
      `/svo/service-offers/${id}`,
    );
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return envelope.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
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
  agreementFileUrl: string | null;
  linkedFileUrls: string[];
  defaultPaymentTerms?: LilySvoPaymentTerm[];
  charges?: LilySvoServiceCharge[];
};

/** Suggested field values from POST .../import-extract (all optional). */
export type LilySvoImportExtraction = {
  serviceName?: string | null;
  serviceCode?: string | null;
  standardPriceThb?: number | string | null;
  billingCycle?: LilySvoBillingCycle | null;
  description?: string | null;
  minimumContractPeriod?: string | null;
  internalNotes?: string | null;
  charges?: LilySvoServiceCharge[] | null;
};

export async function svoImportExtract(file: File): Promise<LilySvoImportExtraction> {
  try {
    const form = new FormData();
    form.append("file", file);
    const res = await lilyApiClient.post<LilySvoApiResponse<LilySvoImportExtraction>>(
      "/svo/service-offers/import-extract",
      form,
    );
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Import failed");
    }
    return envelope.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

/** Primary create: JSON body (optional agreement = URL from {@link lilyUploadToImageApi}). */
export async function svoCreateJson(body: SvoCreateByUrlBody): Promise<LilySvoServiceOfferDetail> {
  try {
    const res = await lilyApiClient.post<LilySvoApiResponse<LilySvoServiceOfferDetail>>(
      "/svo/service-offers",
      body,
    );
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return envelope.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function svoUpdateMultipart(id: number, form: FormData): Promise<LilySvoServiceOfferDetail> {
  try {
    const res = await lilyApiClient.put<LilySvoApiResponse<LilySvoServiceOfferDetail>>(
      `/svo/service-offers/${id}`,
      form,
    );
    const envelope = res.data;
    if (!envelope.success || envelope.data == null) {
      throw new Error(envelope.message ?? "Request failed");
    }
    return envelope.data;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function svoDelete(id: number): Promise<void> {
  try {
    await lilyApiClient.delete(`/svo/service-offers/${id}`);
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

/** GET agreement bytes (uses same auth + refresh as API). */
export async function svoFetchAgreementBlob(serviceOfferId: number): Promise<Blob> {
  try {
    const res = await lilyApiClient.get(`/svo/service-offers/${serviceOfferId}/agreement`, {
      responseType: "blob",
    });
    return res.data as Blob;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

export async function svoFetchLinkedBlob(serviceOfferId: number, linkedId: number): Promise<Blob> {
  try {
    const res = await lilyApiClient.get(
      `/svo/service-offers/${serviceOfferId}/linked/${linkedId}/file`,
      { responseType: "blob" },
    );
    return res.data as Blob;
  } catch (e) {
    throw new Error(axiosErrorMessage(e));
  }
}

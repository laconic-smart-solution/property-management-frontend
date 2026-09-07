import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";
import type {
  FrmFormDto,
  FrmFormPageRequest,
  FrmFormUpsertBody,
  FrmInputDto,
  LilyFrmEnvelope,
  LilyFrmPageMeta,
  MaintenanceRequestFeeTypeDto,
  ServiceContractCreateBody,
  ServiceContractDuplicateBody,
  ServiceContractDto,
  ServiceContractRepaymentScheduleDto,
  ServiceContractPageRequest,
  ServiceContractAdditionalFormPdfPageSize,
  ServiceContractAdditionalFormPdfPreviewBody,
  ServiceContractUpdateBody,
  ServiceContractUpdateAdditionalFormBody,
} from "../types";
import type { SvoServiceOfferDetailForContract } from "../types/svo-service-offer-detail.types";
import { normalizeLilyImageFileUrl } from "../lib/lily-image-url";
import { normalizeServiceContractDto } from "../lib/normalize-service-contract-dto";
import { unwrapLilyFrmData } from "../lib/unwrap-envelope";

export const CONTRACT_ADDITIONAL_FORM_IMAGE_FOLDER = "contracts/additional-form-answers";

export type CreateContractApisOptions = {
  /** API origin (no trailing slash). Defaults to {@link appEnv.lilyApiOrigin}. */
  apiOrigin?: string;
  getAccessToken?: () => string | null | undefined;
};

function unwrapLilyFrmPageable<T>(
  payload: LilyFrmEnvelope<T[]>,
): { items: T[]; meta: LilyFrmPageMeta | null } {
  if (!payload.success || payload.data == null) {
    throw new Error(payload.message || "Request failed");
  }
  const meta = payload.meta as LilyFrmPageMeta | null | undefined;
  return { items: payload.data, meta: meta ?? null };
}

/** Accepts camelCase or snake_case for template prefills (`defaultValue` vs `default_value`). */
function normalizeFrmFormDto(form: FrmFormDto): FrmFormDto {
  const inputs = form.inputs ?? [];
  return {
    ...form,
    inputs: inputs.map((inp): FrmInputDto => {
      const r = inp as FrmInputDto & { default_value?: unknown };
      const raw = r.defaultValue ?? r.default_value;
      let defaultValue: string | null = null;
      if (typeof raw === "string") {
        defaultValue = raw.trim().length > 0 ? raw : null;
      } else if (typeof raw === "number" || typeof raw === "boolean") {
        defaultValue = String(raw);
      }
      return { ...inp, defaultValue };
    }),
  };
}

/**
 * Lily `/api/v1/frm/*` + `/api/v1/service-contracts/*` (see `DYNAMIC_FORM_API.md`).
 */
export function createContractApis(options: CreateContractApisOptions = {}) {
  const origin = (options.apiOrigin ?? appEnv.lilyApiOrigin).replace(/\/$/, "");
  const tokenGetter =
    options.getAccessToken ?? (() => getAccessTokenFromCookies() ?? undefined);

  let tokenOverride: string | null = null;
  const client: AxiosInstance = axios.create({
    baseURL: `${origin}/api/v1`,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
  });

  client.interceptors.request.use((config) => {
    const t = tokenOverride ?? tokenGetter();
    if (t) {
      config.headers = config.headers ?? {};
      (config.headers as Record<string, string>).Authorization = `Bearer ${t}`;
    }
    if (config.data instanceof FormData) {
      // Default instance header is application/json; FormData must use multipart boundary.
      const headers = config.headers;
      if (headers && typeof (headers as { delete?: (name: string) => void }).delete === "function") {
        (headers as { delete: (name: string) => void }).delete("Content-Type");
      } else if (headers) {
        delete (headers as Record<string, string>)["Content-Type"];
      }
    }
    return config;
  });

  attachOrganizationIdInterceptor(client);
  attach401RefreshInterceptor(client, {
    onAccessTokenUpdated: (accessToken) => {
      tokenOverride = accessToken;
    },
  });

  return {
    /**
     * `POST /api/v1/frm/forms/pageable` — paginated form templates for the current org.
     */
    async listFormsPageable(
      body: FrmFormPageRequest,
    ): Promise<{ items: FrmFormDto[]; meta: LilyFrmPageMeta | null }> {
      const res = await client.post<LilyFrmEnvelope<FrmFormDto[]>>("/frm/forms/pageable", {
        pageNumber: body.pageNumber ?? 1,
        pageSize: body.pageSize ?? 20,
        sortBy: body.sortBy ?? "name",
        sortOrder: body.sortOrder ?? "ASC",
        filter: body.filter ?? {},
      });
      const { items, meta } = unwrapLilyFrmPageable(res.data);
      return { items: items.map(normalizeFrmFormDto), meta };
    },

    async listMaintenanceRequestFeeTypesPageable(
      body: {
        pageNumber?: number;
        pageSize?: number;
        sortBy?: string;
        sortOrder?: "ASC" | "DESC";
        filter?: { organizationId?: number; name?: string };
      } = {},
    ): Promise<{ items: MaintenanceRequestFeeTypeDto[]; meta: LilyFrmPageMeta | null }> {
      const res = await client.post<LilyFrmEnvelope<MaintenanceRequestFeeTypeDto[]>>(
        "/maintenance-request-fee-types/pageable",
        {
          pageNumber: body.pageNumber ?? 1,
          pageSize: body.pageSize ?? 200,
          sortBy: body.sortBy ?? "name",
          sortOrder: body.sortOrder ?? "ASC",
          filter: body.filter ?? {},
        },
      );
      return unwrapLilyFrmPageable(res.data);
    },

    async createMaintenanceRequestFeeType(body: {
      organizationId?: number;
      name: string;
    }): Promise<MaintenanceRequestFeeTypeDto> {
      const res = await client.post<LilyFrmEnvelope<MaintenanceRequestFeeTypeDto>>(
        "/maintenance-request-fee-types",
        body,
      );
      return unwrapLilyFrmData(res.data);
    },

    async updateMaintenanceRequestFeeType(
      id: number,
      body: { organizationId?: number; name: string },
    ): Promise<MaintenanceRequestFeeTypeDto> {
      const res = await client.put<LilyFrmEnvelope<MaintenanceRequestFeeTypeDto>>(
        `/maintenance-request-fee-types/${id}`,
        body,
      );
      return unwrapLilyFrmData(res.data);
    },

    async deleteMaintenanceRequestFeeType(id: number): Promise<void> {
      await client.delete<LilyFrmEnvelope<unknown>>(
        `/maintenance-request-fee-types/${id}`,
      );
    },

    async getForm(id: number): Promise<FrmFormDto> {
      const res = await client.get<LilyFrmEnvelope<FrmFormDto>>(`/frm/forms/${id}`);
      return normalizeFrmFormDto(unwrapLilyFrmData(res.data));
    },

    async createForm(body: FrmFormUpsertBody): Promise<FrmFormDto> {
      const res = await client.post<LilyFrmEnvelope<FrmFormDto>>("/frm/forms", body);
      return normalizeFrmFormDto(unwrapLilyFrmData(res.data));
    },

    async updateForm(id: number, body: FrmFormUpsertBody): Promise<FrmFormDto> {
      const res = await client.put<LilyFrmEnvelope<FrmFormDto>>(`/frm/forms/${id}`, body);
      return normalizeFrmFormDto(unwrapLilyFrmData(res.data));
    },

    async deleteForm(id: number): Promise<void> {
      await client.delete<LilyFrmEnvelope<unknown>>(`/frm/forms/${id}`);
    },

    /**
     * `POST /api/v1/service-contracts/pageable` — list contracts (paginated); use instead of legacy GET `/service-contracts`.
     */
    async listContractsPageable(
      body: ServiceContractPageRequest,
    ): Promise<{ items: ServiceContractDto[]; meta: LilyFrmPageMeta | null }> {
      const res = await client.post<LilyFrmEnvelope<ServiceContractDto[]>>(
        "/service-contracts/pageable",
        {
          pageNumber: body.pageNumber ?? 1,
          pageSize: body.pageSize ?? 10,
          sortBy: body.sortBy ?? "updatedAt",
          sortOrder: body.sortOrder ?? "DESC",
          filter: body.filter ?? {},
        },
      );
      const page = unwrapLilyFrmPageable(res.data);
      return {
        ...page,
        items: page.items.map((row) =>
          normalizeServiceContractDto(row as ServiceContractDto & Record<string, unknown>),
        ),
      };
    },

    async getContract(id: number): Promise<ServiceContractDto> {
      const res = await client.get<LilyFrmEnvelope<ServiceContractDto>>(
        `/service-contracts/${id}`,
      );
      return normalizeServiceContractDto(
        unwrapLilyFrmData(res.data) as ServiceContractDto & Record<string, unknown>,
      );
    },

    async createContract(body: ServiceContractCreateBody): Promise<ServiceContractDto> {
      const res = await client.post<LilyFrmEnvelope<ServiceContractDto>>(
        "/service-contracts",
        body,
      );
      return normalizeServiceContractDto(
        unwrapLilyFrmData(res.data) as ServiceContractDto & Record<string, unknown>,
      );
    },

    /**
     * `POST /api/v1/service-contracts/{id}/duplicate` — clone contract; optional body overrides copied fields.
     */
    async duplicateContract(
      id: number,
      body?: ServiceContractDuplicateBody,
    ): Promise<ServiceContractDto> {
      const res = await client.post<LilyFrmEnvelope<ServiceContractDto>>(
        `/service-contracts/${id}/duplicate`,
        body ?? {},
      );
      return normalizeServiceContractDto(
        unwrapLilyFrmData(res.data) as ServiceContractDto & Record<string, unknown>,
      );
    },

    async updateContract(
      id: number,
      body: ServiceContractUpdateBody,
    ): Promise<ServiceContractDto> {
      const res = await client.put<LilyFrmEnvelope<ServiceContractDto>>(
        `/service-contracts/${id}`,
        body,
      );
      return normalizeServiceContractDto(
        unwrapLilyFrmData(res.data) as ServiceContractDto & Record<string, unknown>,
      );
    },

    /** Records customer sign-off and creates the contract repayment schedule exactly once. */
    async markContractCustomerSigned(id: number): Promise<ServiceContractDto> {
      const res = await client.post<LilyFrmEnvelope<ServiceContractDto>>(
        `/service-contracts/${id}/customer-signed`,
      );
      return normalizeServiceContractDto(
        unwrapLilyFrmData(res.data) as ServiceContractDto & Record<string, unknown>,
      );
    },

    /** Returns repayment schedules generated for this contract. */
    async getContractRepaymentSchedules(id: number): Promise<ServiceContractRepaymentScheduleDto[]> {
      const res = await client.get<LilyFrmEnvelope<ServiceContractRepaymentScheduleDto[]>>(
        `/service-contracts/${id}/repayment-schedules`,
      );
      return unwrapLilyFrmData(res.data) ?? [];
    },

    /**
     * `PUT /api/v1/service-contracts/{id}/additional-form` — change template and/or saved answers without a full contract update.
     */
    async updateContractAdditionalForm(
      id: number,
      body: ServiceContractUpdateAdditionalFormBody,
    ): Promise<ServiceContractDto> {
      const res = await client.put<LilyFrmEnvelope<ServiceContractDto>>(
        `/service-contracts/${id}/additional-form`,
        body,
      );
      return normalizeServiceContractDto(
        unwrapLilyFrmData(res.data) as ServiceContractDto & Record<string, unknown>,
      );
    },

    async deleteContract(id: number): Promise<void> {
      await client.delete<LilyFrmEnvelope<unknown>>(`/service-contracts/${id}`);
    },

    /**
     * `GET /api/v1/service-contracts/{id}/additional-form-pdf` — selectable-text PDF from latest submission.
     */
    /** `GET /api/v1/svo/service-offers/{id}` — catalog detail for contract prefill. */
    async getServiceOfferDetail(id: number): Promise<SvoServiceOfferDetailForContract> {
      const res = await client.get<LilyFrmEnvelope<Record<string, unknown>>>(
        `/svo/service-offers/${id}`,
      );
      const raw = unwrapLilyFrmData(res.data);
      const defaultPaymentTerms = Array.isArray(raw.defaultPaymentTerms)
        ? (raw.defaultPaymentTerms as Array<Record<string, unknown>>).map((t) => ({
            id: typeof t.id === "number" ? t.id : undefined,
            deliverables: String(t.deliverables ?? "").trim(),
            paymentPercent: Number(t.paymentPercent ?? 0),
          }))
        : [];
      return {
        id: Number(raw.id),
        serviceName: String(raw.serviceName ?? "").trim() || `Service #${raw.id}`,
        serviceCode: String(raw.serviceCode ?? "").trim(),
        standardPriceThb: Number(raw.standardPriceThb ?? 0),
        billingCycle: String(raw.billingCycle ?? "MONTHLY") as SvoServiceOfferDetailForContract["billingCycle"],
        paymentStructure: String(raw.paymentStructure ?? "FULL") as SvoServiceOfferDetailForContract["paymentStructure"],
        defaultPaymentTerms,
      };
    },

    async getAdditionalFormPdfBlob(
      contractId: number,
      options?: { download?: boolean; pageSize?: ServiceContractAdditionalFormPdfPageSize },
    ): Promise<Blob> {
      const res = await client.get(`/service-contracts/${contractId}/additional-form-pdf`, {
        params: {
          download: options?.download === true ? true : undefined,
          pageSize: options?.pageSize,
        },
        responseType: "blob",
        headers: {
          Accept: "application/pdf",
        },
      });
      return res.data as Blob;
    },

    /**
     * `POST /api/v1/service-contracts/{id}/additional-form-pdf/preview` — PDF with draft overrides (workspace).
     */
    async previewAdditionalFormPdf(
      contractId: number,
      body: ServiceContractAdditionalFormPdfPreviewBody,
    ): Promise<Blob> {
      const res = await client.post(`/service-contracts/${contractId}/additional-form-pdf/preview`, body, {
        responseType: "blob",
        headers: {
          Accept: "application/pdf",
          "Content-Type": "application/json",
        },
      });
      return res.data as Blob;
    },

    /**
     * `POST /api/v1/image/file` — upload image for rich-text additional-form answers.
     */
    async uploadImageFile(
      file: File,
      folderPath: string = CONTRACT_ADDITIONAL_FORM_IMAGE_FOLDER,
    ): Promise<string> {
      const form = new FormData();
      form.append("file", file);
      const res = await client.post<LilyFrmEnvelope<{ fileUrl?: string }>>(
        "/image/file",
        form,
        {
          params: folderPath.trim() ? { folderPath: folderPath.trim() } : undefined,
        },
      );
      const raw = res.data.data?.fileUrl?.trim();
      if (!raw) {
        throw new Error(res.data.message || "Image upload did not return a file URL");
      }
      return normalizeLilyImageFileUrl(raw);
    },
  };
}

export type ContractApis = ReturnType<typeof createContractApis>;

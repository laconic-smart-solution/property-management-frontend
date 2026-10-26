import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import type {
  FrmFormDto,
  FrmFormPageRequest,
  FrmFormUpsertBody,
  FrmInputDto,
  LilyFrmEnvelope,
  LilyFrmPageMeta,
  MaintenanceRequestFeeTypeDto,
} from "@repo/contract";
import { normalizeLilyImageFileUrl, unwrapLilyFrmData } from "@repo/contract";
import axios, { type AxiosInstance } from "axios";
import { normalizeRentalContractDto } from "../lib/normalize-rental-contract-dto";
import type {
  RentalContractAdditionalFormPdfPageSize,
  RentalContractAdditionalFormPdfPreviewBody,
  RentalContractCreateBody,
  RentalContractDuplicateBody,
  RentalContractDto,
  RentalContractPageRequest,
  RentalContractRepaymentScheduleDto,
  RentalContractUpdateAdditionalFormBody,
  RentalContractUpdateBody,
} from "../types";

export const RENTAL_CONTRACT_ADDITIONAL_FORM_IMAGE_FOLDER =
  "rental-contracts/additional-form-answers";

export type CreateRentalContractApisOptions = {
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
 * Lily `/api/v1/frm/*` + `/api/v1/rental-contracts/*`.
 */
export function createRentalContractApis(options: CreateRentalContractApisOptions = {}) {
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
      await client.delete<LilyFrmEnvelope<unknown>>(`/maintenance-request-fee-types/${id}`);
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

    async listRentalContractsPageable(
      body: RentalContractPageRequest,
    ): Promise<{ items: RentalContractDto[]; meta: LilyFrmPageMeta | null }> {
      const res = await client.post<LilyFrmEnvelope<RentalContractDto[]>>(
        "/rental-contracts/pageable",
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
          normalizeRentalContractDto(row as RentalContractDto & Record<string, unknown>),
        ),
      };
    },

    async getRentalContract(id: number): Promise<RentalContractDto> {
      const res = await client.get<LilyFrmEnvelope<RentalContractDto>>(
        `/rental-contracts/${id}`,
      );
      return normalizeRentalContractDto(
        unwrapLilyFrmData(res.data) as RentalContractDto & Record<string, unknown>,
      );
    },

    async createRentalContract(body: RentalContractCreateBody): Promise<RentalContractDto> {
      const res = await client.post<LilyFrmEnvelope<RentalContractDto>>(
        "/rental-contracts",
        body,
      );
      return normalizeRentalContractDto(
        unwrapLilyFrmData(res.data) as RentalContractDto & Record<string, unknown>,
      );
    },

    async duplicateRentalContract(
      id: number,
      body?: RentalContractDuplicateBody,
    ): Promise<RentalContractDto> {
      const res = await client.post<LilyFrmEnvelope<RentalContractDto>>(
        `/rental-contracts/${id}/duplicate`,
        body ?? {},
      );
      return normalizeRentalContractDto(
        unwrapLilyFrmData(res.data) as RentalContractDto & Record<string, unknown>,
      );
    },

    async updateRentalContract(
      id: number,
      body: RentalContractUpdateBody,
    ): Promise<RentalContractDto> {
      const res = await client.put<LilyFrmEnvelope<RentalContractDto>>(
        `/rental-contracts/${id}`,
        body,
      );
      return normalizeRentalContractDto(
        unwrapLilyFrmData(res.data) as RentalContractDto & Record<string, unknown>,
      );
    },

    async updateRentalContractAdditionalForm(
      id: number,
      body: RentalContractUpdateAdditionalFormBody,
    ): Promise<RentalContractDto> {
      const res = await client.put<LilyFrmEnvelope<RentalContractDto>>(
        `/rental-contracts/${id}/additional-form`,
        body,
      );
      return normalizeRentalContractDto(
        unwrapLilyFrmData(res.data) as RentalContractDto & Record<string, unknown>,
      );
    },

    async deleteRentalContract(id: number): Promise<void> {
      await client.delete<LilyFrmEnvelope<unknown>>(`/rental-contracts/${id}`);
    },

    async getAdditionalFormPdfBlob(
      contractId: number,
      options?: { download?: boolean; pageSize?: RentalContractAdditionalFormPdfPageSize },
    ): Promise<Blob> {
      const res = await client.get(`/rental-contracts/${contractId}/additional-form-pdf`, {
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

    async previewAdditionalFormPdf(
      contractId: number,
      body: RentalContractAdditionalFormPdfPreviewBody,
    ): Promise<Blob> {
      const res = await client.post(
        `/rental-contracts/${contractId}/additional-form-pdf/preview`,
        body,
        {
          responseType: "blob",
          headers: {
            Accept: "application/pdf",
            "Content-Type": "application/json",
          },
        },
      );
      return res.data as Blob;
    },

    async uploadImageFile(
      file: File,
      folderPath: string = RENTAL_CONTRACT_ADDITIONAL_FORM_IMAGE_FOLDER,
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

    async getContractRepaymentSchedules(id: number): Promise<RentalContractRepaymentScheduleDto[]> {
      const res = await client.get<LilyFrmEnvelope<RentalContractRepaymentScheduleDto[]>>(
        `/rental-contracts/${id}/repayment-schedules`,
      );
      return unwrapLilyFrmData(res.data);
    },

    async markCustomerSigned(id: number): Promise<RentalContractDto> {
      const res = await client.post<LilyFrmEnvelope<RentalContractDto>>(
        `/rental-contracts/${id}/customer-signed`,
      );
      return normalizeRentalContractDto(unwrapLilyFrmData(res.data));
    },

    async generateRepaymentSchedule(id: number): Promise<RentalContractDto> {
      const res = await client.post<LilyFrmEnvelope<RentalContractDto>>(
        `/rental-contracts/${id}/generate-repayment-schedule`,
      );
      return normalizeRentalContractDto(unwrapLilyFrmData(res.data));
    },
  };
}

export type RentalContractApis = ReturnType<typeof createRentalContractApis>;

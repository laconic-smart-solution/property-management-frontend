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
  LilyFrmEnvelope,
  LilyFrmPageMeta,
  ServiceContractCreateBody,
  ServiceContractDuplicateBody,
  ServiceContractDto,
  ServiceContractPageRequest,
  ServiceContractUpdateBody,
} from "../types";
import { unwrapLilyFrmData } from "../lib/unwrap-envelope";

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
      return unwrapLilyFrmPageable(res.data);
    },

    async getForm(id: number): Promise<FrmFormDto> {
      const res = await client.get<LilyFrmEnvelope<FrmFormDto>>(`/frm/forms/${id}`);
      return unwrapLilyFrmData(res.data);
    },

    async createForm(body: FrmFormUpsertBody): Promise<FrmFormDto> {
      const res = await client.post<LilyFrmEnvelope<FrmFormDto>>("/frm/forms", body);
      return unwrapLilyFrmData(res.data);
    },

    async updateForm(id: number, body: FrmFormUpsertBody): Promise<FrmFormDto> {
      const res = await client.put<LilyFrmEnvelope<FrmFormDto>>(`/frm/forms/${id}`, body);
      return unwrapLilyFrmData(res.data);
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
      return unwrapLilyFrmPageable(res.data);
    },

    async getContract(id: number): Promise<ServiceContractDto> {
      const res = await client.get<LilyFrmEnvelope<ServiceContractDto>>(
        `/service-contracts/${id}`,
      );
      return unwrapLilyFrmData(res.data);
    },

    async createContract(body: ServiceContractCreateBody): Promise<ServiceContractDto> {
      const res = await client.post<LilyFrmEnvelope<ServiceContractDto>>(
        "/service-contracts",
        body,
      );
      return unwrapLilyFrmData(res.data);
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
      return unwrapLilyFrmData(res.data);
    },

    async updateContract(
      id: number,
      body: ServiceContractUpdateBody,
    ): Promise<ServiceContractDto> {
      const res = await client.put<LilyFrmEnvelope<ServiceContractDto>>(
        `/service-contracts/${id}`,
        body,
      );
      return unwrapLilyFrmData(res.data);
    },

    async deleteContract(id: number): Promise<void> {
      await client.delete<LilyFrmEnvelope<unknown>>(`/service-contracts/${id}`);
    },
  };
}

export type ContractApis = ReturnType<typeof createContractApis>;

import { getAccessToken as getAccessTokenFromCookies } from "@repo/auth-shared";
import {
  attach401RefreshInterceptor,
  attachOrganizationIdInterceptor,
} from "@repo/auth-ui";
import { appEnv } from "@repo/config/public-env";
import axios, { type AxiosInstance } from "axios";
import type {
  FrmFormDto,
  FrmFormUpsertBody,
  LilyFrmEnvelope,
  ServiceContractCreateBody,
  ServiceContractDto,
  ServiceContractUpdateBody,
} from "../types";
import { unwrapLilyFrmData } from "../lib/unwrap-envelope";

export type CreateContractApisOptions = {
  /** API origin (no trailing slash). Defaults to {@link appEnv.lilyApiOrigin}. */
  apiOrigin?: string;
  getAccessToken?: () => string | null | undefined;
};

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
    async listForms(): Promise<FrmFormDto[]> {
      const res = await client.get<LilyFrmEnvelope<FrmFormDto[]>>("/frm/forms");
      return unwrapLilyFrmData(res.data);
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

    async listContracts(): Promise<ServiceContractDto[]> {
      const res =
        await client.get<LilyFrmEnvelope<ServiceContractDto[]>>("/service-contracts");
      return unwrapLilyFrmData(res.data);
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

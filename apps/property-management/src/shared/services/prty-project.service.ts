import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyPageResult,
  PrtyProjectCreateRequest,
  PrtyProjectDto,
  PrtyProjectNestedCreateRequest,
  PrtyProjectPageRequest,
  PrtyProjectSummaryDto,
  PrtyProjectUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyProjectService = {
  page: async (body: PrtyProjectPageRequest): Promise<PrtyPageResult<PrtyProjectDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyProjectDto[]>>(
      "/projects/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  pageAll: async (body: PrtyProjectPageRequest): Promise<PrtyPageResult<PrtyProjectSummaryDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyProjectSummaryDto[]>>(
      "/projects/all/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getAll: async (): Promise<PrtyProjectDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyProjectDto[]>>("/projects");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyProjectDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyProjectDto>>(`/projects/${id}`);
    return res.data.data;
  },

  create: async (body: PrtyProjectCreateRequest): Promise<PrtyProjectDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyProjectDto>>("/projects", body);
    return res.data.data;
  },

  createNested: async (body: PrtyProjectNestedCreateRequest): Promise<PrtyProjectDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyProjectDto>>("/projects/nested", body);
    return res.data.data;
  },

  update: async (id: number, body: PrtyProjectUpdateRequest): Promise<PrtyProjectDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyProjectDto>>(
      `/projects/${id}`,
      body,
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/projects/${id}`);
  },
};

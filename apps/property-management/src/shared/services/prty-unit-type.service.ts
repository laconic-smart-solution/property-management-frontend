import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyPageResult,
  PrtyUnitTypeCreateRequest,
  PrtyUnitTypeDto,
  PrtyUnitTypePageRequest,
  PrtyUnitTypeUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyUnitTypeService = {
  page: async (
    body: PrtyUnitTypePageRequest,
  ): Promise<PrtyPageResult<PrtyUnitTypeDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitTypeDto[]>>(
      "/unit-types/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getAll: async (): Promise<PrtyUnitTypeDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyUnitTypeDto[]>>(
      "/unit-types",
    );
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyUnitTypeDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyUnitTypeDto>>(
      `/unit-types/${id}`,
    );
    return res.data.data;
  },

  create: async (body: PrtyUnitTypeCreateRequest): Promise<PrtyUnitTypeDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitTypeDto>>(
      "/unit-types",
      body,
    );
    return res.data.data;
  },

  update: async (
    id: number,
    body: PrtyUnitTypeUpdateRequest,
  ): Promise<PrtyUnitTypeDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyUnitTypeDto>>(
      `/unit-types/${id}`,
      body,
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/unit-types/${id}`);
  },
};

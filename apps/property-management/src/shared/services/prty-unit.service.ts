import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyPageResult,
  PrtyUnitCreateRequest,
  PrtyUnitDto,
  PrtyUnitPageRequest,
  PrtyUnitUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyUnitService = {
  page: async (body: PrtyUnitPageRequest): Promise<PrtyPageResult<PrtyUnitDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitDto[]>>(
      "/units/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getAll: async (): Promise<PrtyUnitDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyUnitDto[]>>("/units");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyUnitDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyUnitDto>>(`/units/${id}`);
    return res.data.data;
  },

  create: async (body: PrtyUnitCreateRequest): Promise<PrtyUnitDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitDto>>("/units", body);
    return res.data.data;
  },

  update: async (id: number, body: PrtyUnitUpdateRequest): Promise<PrtyUnitDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyUnitDto>>(`/units/${id}`, body);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/units/${id}`);
  },
};

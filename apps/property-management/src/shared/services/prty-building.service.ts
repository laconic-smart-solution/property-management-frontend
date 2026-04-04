import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyBuildingCreateRequest,
  PrtyBuildingDto,
  PrtyBuildingPageRequest,
  PrtyBuildingUpdateRequest,
  PrtyPageResult,
} from "@property-management/shared/types/prty-api.types";

export const prtyBuildingService = {
  page: async (
    body: PrtyBuildingPageRequest,
  ): Promise<PrtyPageResult<PrtyBuildingDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyBuildingDto[]>>(
      "/buildings/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getAll: async (): Promise<PrtyBuildingDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyBuildingDto[]>>("/buildings");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyBuildingDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyBuildingDto>>(`/buildings/${id}`);
    return res.data.data;
  },

  create: async (body: PrtyBuildingCreateRequest): Promise<PrtyBuildingDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyBuildingDto>>("/buildings", body);
    return res.data.data;
  },

  update: async (id: number, body: PrtyBuildingUpdateRequest): Promise<PrtyBuildingDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyBuildingDto>>(
      `/buildings/${id}`,
      body,
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/buildings/${id}`);
  },
};

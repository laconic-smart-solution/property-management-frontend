import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyFloorCreateRequest,
  PrtyFloorDto,
  PrtyFloorPageRequest,
  PrtyFloorUpdateRequest,
  PrtyPageResult,
} from "@property-management/shared/types/prty-api.types";

export const prtyFloorService = {
  page: async (
    body: PrtyFloorPageRequest,
  ): Promise<PrtyPageResult<PrtyFloorDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyFloorDto[]>>(
      "/floors/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(Array.isArray(rows) ? rows : [], res.data.meta, {
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
    });
  },

  getAll: async (): Promise<PrtyFloorDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyFloorDto[]>>("/floors");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyFloorDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyFloorDto>>(
      `/floors/${id}`,
    );
    return res.data.data;
  },

  create: async (body: PrtyFloorCreateRequest): Promise<PrtyFloorDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyFloorDto>>(
      "/floors",
      body,
    );
    return res.data.data;
  },

  update: async (
    id: number,
    body: PrtyFloorUpdateRequest,
  ): Promise<PrtyFloorDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyFloorDto>>(
      `/floors/${id}`,
      Object.fromEntries(
        Object.entries(body).filter(([_, v]) => v !== "layout"),
      ),
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/floors/${id}`);
  },
};

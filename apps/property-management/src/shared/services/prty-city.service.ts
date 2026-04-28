import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyCityCreateRequest,
  PrtyCityDto,
  PrtyCityPageRequest,
  PrtyCityUpdateRequest,
  PrtyPageResult,
} from "@property-management/shared/types/prty-api.types";

export const prtyCityService = {
  page: async (
    body: PrtyCityPageRequest,
  ): Promise<PrtyPageResult<PrtyCityDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyCityDto[]>>(
      "/cities/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(Array.isArray(rows) ? rows : [], res.data.meta, {
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
    });
  },

  getAll: async (): Promise<PrtyCityDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyCityDto[]>>("/cities");
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  },

  getById: async (id: number): Promise<PrtyCityDto> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyCityDto>>(`/cities/${id}`);
    return res.data.data;
  },

  create: async (body: PrtyCityCreateRequest): Promise<PrtyCityDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyCityDto>>("/cities", body);
    return res.data.data;
  },

  update: async (id: number, body: PrtyCityUpdateRequest): Promise<PrtyCityDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyCityDto>>(`/cities/${id}`, body);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/cities/${id}`);
  },
};

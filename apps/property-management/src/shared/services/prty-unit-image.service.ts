import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyPageResult,
  PrtyUnitImageCreateRequest,
  PrtyUnitImageDto,
  PrtyUnitImagePageRequest,
  PrtyUnitImageUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

export const prtyUnitImageService = {
  page: async (
    body: PrtyUnitImagePageRequest,
  ): Promise<PrtyPageResult<PrtyUnitImageDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitImageDto[]>>(
      "/unit-images/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(Array.isArray(rows) ? rows : [], res.data.meta, {
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
    });
  },

  create: async (body: PrtyUnitImageCreateRequest): Promise<PrtyUnitImageDto> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitImageDto>>(
      "/unit-images",
      body,
    );
    return res.data.data;
  },

  update: async (
    id: number,
    body: PrtyUnitImageUpdateRequest,
  ): Promise<PrtyUnitImageDto> => {
    const res = await prtyClient.put<ApiEnvelope<PrtyUnitImageDto>>(
      `/unit-images/${id}`,
      body,
    );
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`/unit-images/${id}`);
  },
};

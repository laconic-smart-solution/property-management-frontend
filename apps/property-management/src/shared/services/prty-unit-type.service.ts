import { appEnv } from "@repo/config/public-env";
import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import {
  PRTY_CODE_VALUE_CATEGORY_UNIT_TYPE,
  type ApiEnvelope,
  type CodeValueTypeCreateRequest,
  type CodeValueTypeDto,
  type CodeValueTypeFilter,
  type CodeValueTypePageRequest,
  type CodeValueTypeUpdateRequest,
  type PrtyPageResult,
  type PrtyUnitTypeCreateRequest,
  type PrtyUnitTypeDto,
  type PrtyUnitTypePageRequest,
  type PrtyUnitTypeUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

const CATEGORY = PRTY_CODE_VALUE_CATEGORY_UNIT_TYPE;

function apiV1Root(): string {
  return `${appEnv.prtyApiOrigin}/api/v1`;
}

function toPrtyUnitTypeDto(row: CodeValueTypeDto): PrtyUnitTypeDto {
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    type: row.type,
    color: row.color,
  };
}

function isUnitTypeRow(row: CodeValueTypeDto): boolean {
  return String(row.category ?? "").toUpperCase() === CATEGORY;
}

function toCodeValuePageRequest(
  body: PrtyUnitTypePageRequest,
): CodeValueTypePageRequest {
  const filter: CodeValueTypeFilter = { category: CATEGORY };
  if (body.filter?.type?.trim()) filter.type = body.filter.type.trim();
  if (body.filter?.color?.trim()) filter.color = body.filter.color.trim();
  return {
    pageNumber: body.pageNumber,
    pageSize: body.pageSize,
    sortBy: body.sortBy,
    sortOrder: body.sortOrder,
    filter,
  };
}

export const prtyUnitTypeService = {
  page: async (
    body: PrtyUnitTypePageRequest,
  ): Promise<PrtyPageResult<PrtyUnitTypeDto>> => {
    const res = await prtyClient.post<ApiEnvelope<CodeValueTypeDto[]>>(
      `${apiV1Root()}/code-value-types/pageable`,
      toCodeValuePageRequest(body),
    );
    const rows = res.data.data;
    const mapped = (Array.isArray(rows) ? rows : [])
      .filter(isUnitTypeRow)
      .map(toPrtyUnitTypeDto);
    return toPrtyPageResult(
      mapped,
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getAll: async (): Promise<PrtyUnitTypeDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<CodeValueTypeDto[]>>(
      `${apiV1Root()}/code-value-types`,
    );
    const data = res.data.data;
    return (Array.isArray(data) ? data : [])
      .filter(isUnitTypeRow)
      .map(toPrtyUnitTypeDto);
  },

  getById: async (id: number): Promise<PrtyUnitTypeDto> => {
    const res = await prtyClient.get<ApiEnvelope<CodeValueTypeDto>>(
      `${apiV1Root()}/code-value-types/${id}`,
    );
    const row = res.data.data;
    if (!isUnitTypeRow(row)) {
      throw new Error("Not a unit type code value");
    }
    return toPrtyUnitTypeDto(row);
  },

  create: async (body: PrtyUnitTypeCreateRequest): Promise<PrtyUnitTypeDto> => {
    const payload: CodeValueTypeCreateRequest = {
      category: CATEGORY,
      type: body.type,
      color: body.color,
    };
    const res = await prtyClient.post<ApiEnvelope<CodeValueTypeDto>>(
      `${apiV1Root()}/code-value-types`,
      payload,
    );
    return toPrtyUnitTypeDto(res.data.data);
  },

  update: async (
    id: number,
    body: PrtyUnitTypeUpdateRequest,
  ): Promise<PrtyUnitTypeDto> => {
    const payload: CodeValueTypeUpdateRequest = {
      category: CATEGORY,
      type: body.type,
      color: body.color,
    };
    const res = await prtyClient.put<ApiEnvelope<CodeValueTypeDto>>(
      `${apiV1Root()}/code-value-types/${id}`,
      payload,
    );
    return toPrtyUnitTypeDto(res.data.data);
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`${apiV1Root()}/code-value-types/${id}`);
  },
};

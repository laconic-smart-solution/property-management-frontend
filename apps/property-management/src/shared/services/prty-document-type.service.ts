import { appEnv } from "@repo/config/public-env";
import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import {
  PRTY_CODE_VALUE_CATEGORY_DOCUMENT_TYPE,
  type ApiEnvelope,
  type CodeValueTypeCreateRequest,
  type CodeValueTypeDto,
  type CodeValueTypeFilter,
  type CodeValueTypePageRequest,
  type CodeValueTypeUpdateRequest,
  type PrtyDocumentTypeCreateRequest,
  type PrtyDocumentTypeDto,
  type PrtyDocumentTypePageRequest,
  type PrtyDocumentTypeUpdateRequest,
  type PrtyPageResult,
} from "@property-management/shared/types/prty-api.types";

const CATEGORY = PRTY_CODE_VALUE_CATEGORY_DOCUMENT_TYPE;

function apiV1Root(): string {
  return `${appEnv.prtyApiOrigin}/api/v1`;
}

function toDocumentTypeDto(row: CodeValueTypeDto): PrtyDocumentTypeDto {
  return {
    id: row.id,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    type: row.type,
    color: row.color,
  };
}

function isDocumentTypeRow(row: CodeValueTypeDto): boolean {
  return String(row.category ?? "").toUpperCase() === CATEGORY;
}

function toCodeValuePageRequest(
  body: PrtyDocumentTypePageRequest,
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

export const prtyDocumentTypeService = {
  page: async (
    body: PrtyDocumentTypePageRequest,
  ): Promise<PrtyPageResult<PrtyDocumentTypeDto>> => {
    const res = await prtyClient.post<ApiEnvelope<CodeValueTypeDto[]>>(
      `${apiV1Root()}/code-value-types/pageable`,
      toCodeValuePageRequest(body),
    );
    const rows = res.data.data;
    const mapped = (Array.isArray(rows) ? rows : [])
      .filter(isDocumentTypeRow)
      .map(toDocumentTypeDto);
    return toPrtyPageResult(
      mapped,
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  /** Uses `POST …/code-value-types/pageable` only (api-docs: type lists use pageable). */
  getAll: async (): Promise<PrtyDocumentTypeDto[]> => {
    const pageSize = 500;
    let pageNumber = 1;
    const acc: PrtyDocumentTypeDto[] = [];
    while (true) {
      const res = await prtyDocumentTypeService.page({ pageNumber, pageSize });
      if (res.data.length === 0) break;
      acc.push(...res.data);
      if (res.data.length < pageSize) break;
      pageNumber += 1;
    }
    return acc;
  },

  getById: async (id: number): Promise<PrtyDocumentTypeDto> => {
    const res = await prtyClient.get<ApiEnvelope<CodeValueTypeDto>>(
      `${apiV1Root()}/code-value-types/${id}`,
    );
    const row = res.data.data;
    if (!isDocumentTypeRow(row)) {
      throw new Error("Not a document type code value");
    }
    return toDocumentTypeDto(row);
  },

  create: async (
    body: PrtyDocumentTypeCreateRequest,
  ): Promise<PrtyDocumentTypeDto> => {
    const payload: CodeValueTypeCreateRequest = {
      category: CATEGORY,
      type: body.type,
      color: body.color,
    };
    const res = await prtyClient.post<ApiEnvelope<CodeValueTypeDto>>(
      `${apiV1Root()}/code-value-types`,
      payload,
    );
    return toDocumentTypeDto(res.data.data);
  },

  update: async (
    id: number,
    body: PrtyDocumentTypeUpdateRequest,
  ): Promise<PrtyDocumentTypeDto> => {
    const payload: CodeValueTypeUpdateRequest = {
      category: CATEGORY,
      type: body.type,
      color: body.color,
    };
    const res = await prtyClient.put<ApiEnvelope<CodeValueTypeDto>>(
      `${apiV1Root()}/code-value-types/${id}`,
      payload,
    );
    return toDocumentTypeDto(res.data.data);
  },

  delete: async (id: number): Promise<void> => {
    await prtyClient.delete(`${apiV1Root()}/code-value-types/${id}`);
  },
};

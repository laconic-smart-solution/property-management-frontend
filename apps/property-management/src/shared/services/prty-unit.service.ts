import { prtyClient } from "@property-management/shared/api/prty-client";
import { toPrtyPageResult } from "@property-management/shared/lib/prty-page.utils";
import type {
  ApiEnvelope,
  PrtyPageResult,
  PrtyUnitCreateRequest,
  PrtyUnitImportFileDto,
  PrtyUnitImportFilePageRequest,
  PrtyUnitImportFileRowErrorDto,
  PrtyUnitDto,
  PrtyUnitPageRequest,
  PrtyUnitUpdateRequest,
} from "@property-management/shared/types/prty-api.types";

type DownloadBlobResult = {
  blob: Blob;
  filename: string;
};

function parseFilenameFromContentDisposition(header: string | undefined, fallback: string): string {
  if (!header) return fallback;
  const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1]).replace(/^["']|["']$/g, "");
    } catch {
      return utf8Match[1];
    }
  }
  const simpleMatch = header.match(/filename="?([^"]+)"?/i);
  return simpleMatch?.[1] ?? fallback;
}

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

  downloadTemplate: async (): Promise<DownloadBlobResult> => {
    const res = await prtyClient.get<Blob>("/units/template", { responseType: "blob" });
    return {
      blob: res.data,
      filename: parseFilenameFromContentDisposition(
        res.headers["content-disposition"],
        "prty-unit-template.xlsx",
      ),
    };
  },

  exportExcel: async (body: PrtyUnitPageRequest): Promise<DownloadBlobResult> => {
    const res = await prtyClient.post<Blob>("/units/export", body, { responseType: "blob" });
    return {
      blob: res.data,
      filename: parseFilenameFromContentDisposition(
        res.headers["content-disposition"],
        "prty-unit-export.xlsx",
      ),
    };
  },

  uploadImportFile: async (file: File): Promise<PrtyUnitImportFileDto> => {
    const form = new FormData();
    form.append("file", file);
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitImportFileDto>>(
      "/units/import-files",
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );
    return res.data.data;
  },

  pageImportFiles: async (
    body: PrtyUnitImportFilePageRequest,
  ): Promise<PrtyPageResult<PrtyUnitImportFileDto>> => {
    const res = await prtyClient.post<ApiEnvelope<PrtyUnitImportFileDto[]>>(
      "/units/import-files/pageable",
      body,
    );
    const rows = res.data.data;
    return toPrtyPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  listImportErrors: async (importFileId: number): Promise<PrtyUnitImportFileRowErrorDto[]> => {
    const res = await prtyClient.get<ApiEnvelope<PrtyUnitImportFileRowErrorDto[]>>(
      `/units/import-files/${importFileId}/errors`,
    );
    return Array.isArray(res.data.data) ? res.data.data : [];
  },
};

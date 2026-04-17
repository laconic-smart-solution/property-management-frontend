import { tnntClient } from "@tenant-management/shared/api/tnnt-client";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import type {
  TnntApiEnvelope,
  TnntLeaseContractCreateRequest,
  TnntLeaseContractDto,
  TnntLeaseContractPageRequest,
  TnntLeaseContractStatusUpdateRequest,
  TnntLeaseContractUpdateRequest,
  TnntPageResult,
} from "@tenant-management/shared/types/tnnt-api.types";

export const tnntLeaseContractService = {
  create: async (
    body: TnntLeaseContractCreateRequest,
  ): Promise<TnntLeaseContractDto> => {
    const res = await tnntClient.post<TnntApiEnvelope<TnntLeaseContractDto>>(
      "/contracts",
      body,
    );
    return res.data.data;
  },

  getById: async (id: number): Promise<TnntLeaseContractDto> => {
    const res = await tnntClient.get<TnntApiEnvelope<TnntLeaseContractDto>>(
      `/contracts/${id}`,
    );
    return res.data.data;
  },

  update: async (
    id: number,
    body: TnntLeaseContractUpdateRequest,
  ): Promise<TnntLeaseContractDto> => {
    const res = await tnntClient.put<TnntApiEnvelope<TnntLeaseContractDto>>(
      `/contracts/${id}`,
      body,
    );
    return res.data.data;
  },

  /** `PATCH /api/tnnt/v1/contracts/{id}/status` — admin workflow status. */
  updateStatus: async (
    id: number,
    body: TnntLeaseContractStatusUpdateRequest,
  ): Promise<TnntLeaseContractDto> => {
    const res = await tnntClient.patch<TnntApiEnvelope<TnntLeaseContractDto>>(
      `/contracts/${id}/status`,
      body,
    );
    return res.data.data;
  },

  page: async (
    body: TnntLeaseContractPageRequest,
  ): Promise<TnntPageResult<TnntLeaseContractDto>> => {
    const res = await tnntClient.post<TnntApiEnvelope<TnntLeaseContractDto[]>>(
      "/contracts/pageable",
      body,
    );
    const rows = res.data.data;
    return toTnntPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  downloadPdf: async (id: number): Promise<Blob> => {
    const res = await tnntClient.get<Blob>(`/contracts/${id}/pdf`, {
      responseType: "blob",
    });
    return res.data;
  },
};

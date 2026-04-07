import { tnntClient } from "@tenant-management/shared/api/tnnt-client";
import { toTnntPageResult } from "@tenant-management/shared/lib/tnnt-page.utils";
import type {
  TnntApiEnvelope,
  TnntCustomerCreateRequest,
  TnntCustomerDto,
  TnntCustomerPageRequest,
  TnntCustomerUpdateRequest,
  TnntPageResult,
} from "@tenant-management/shared/types/tnnt-api.types";

export const tnntCustomerService = {
  page: async (body: TnntCustomerPageRequest): Promise<TnntPageResult<TnntCustomerDto>> => {
    const res = await tnntClient.post<TnntApiEnvelope<TnntCustomerDto[]>>(
      "/customers/pageable",
      body,
    );
    const rows = res.data.data;
    return toTnntPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },

  getById: async (id: number): Promise<TnntCustomerDto> => {
    const res = await tnntClient.get<TnntApiEnvelope<TnntCustomerDto>>(`/customers/${id}`);
    return res.data.data;
  },

  create: async (body: TnntCustomerCreateRequest): Promise<TnntCustomerDto> => {
    const res = await tnntClient.post<TnntApiEnvelope<TnntCustomerDto>>("/customers", body);
    return res.data.data;
  },

  update: async (id: number, body: TnntCustomerUpdateRequest): Promise<TnntCustomerDto> => {
    const res = await tnntClient.put<TnntApiEnvelope<TnntCustomerDto>>(`/customers/${id}`, body);
    return res.data.data;
  },

  delete: async (id: number): Promise<void> => {
    await tnntClient.delete(`/customers/${id}`);
  },
};

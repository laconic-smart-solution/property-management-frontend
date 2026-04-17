import { custTnntClient } from "../api/cust-tnnt-client";
import { toTnntPageResult } from "../lib/cust-tnnt-page.utils";
import type {
  TnntApiEnvelope,
  TnntLeaseContractDto,
  TnntLeaseContractPageRequest,
  TnntPageResult,
} from "../types/cust-lease-api.types";

export const customerLeaseContractService = {
  getById: async (id: number): Promise<TnntLeaseContractDto> => {
    const res = await custTnntClient.get<TnntApiEnvelope<TnntLeaseContractDto>>(
      `/contracts/${id}`,
    );
    return res.data.data;
  },

  /**
   * Current customer’s contracts (scoped by auth token).
   * `POST /api/tnnt/v1/contracts/my/pageable`
   */
  myPage: async (
    body: TnntLeaseContractPageRequest,
  ): Promise<TnntPageResult<TnntLeaseContractDto>> => {
    const res = await custTnntClient.post<TnntApiEnvelope<TnntLeaseContractDto[]>>(
      "/contracts/my/pageable",
      body,
    );
    const rows = res.data.data;
    return toTnntPageResult(
      Array.isArray(rows) ? rows : [],
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },
};

import { customerInvoiceClient } from "../api/customer-invoice-client";
import { toTnntPageResult } from "../lib/cust-tnnt-page.utils";
import type {
  TnntApiEnvelope,
  TnntLeaseContractDto,
  TnntLeaseContractPageRequest,
  TnntPageResult,
} from "../types/cust-lease-api.types";

export const customerLeaseContractService = {
  /** `GET /api/v1/service-contracts/{id}` → OpenAPI `ServiceContractDto`. */
  getById: async (id: number): Promise<TnntLeaseContractDto> => {
    const res = await customerInvoiceClient.get<TnntApiEnvelope<TnntLeaseContractDto>>(
      `/service-contracts/${id}`,
    );
    return res.data.data;
  },

  /**
   * Page service contracts. Request body: OpenAPI `ServiceContractPageRequest`.
   * Filter with `filter.customerUserId` to scope to the signed-in customer user.
   * `POST /api/v1/service-contracts/pageable`
   */
  myPage: async (
    body: TnntLeaseContractPageRequest,
  ): Promise<TnntPageResult<TnntLeaseContractDto>> => {
    const res = await customerInvoiceClient.post<TnntApiEnvelope<TnntLeaseContractDto[]>>(
      "/service-contracts/pageable",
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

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
   * Additional-form responses as PDF (`GET /service-contracts/{id}/additional-form-pdf`).
   * Requires the contract to have an additional form template on the server.
   */
  getAdditionalFormPdfBlob: async (id: number): Promise<Blob> => {
    const res = await customerInvoiceClient.get(
      `/service-contracts/${id}/additional-form-pdf`,
      {
        params: { download: "true" },
        responseType: "blob",
        headers: { Accept: "application/pdf" },
      },
    );
    return res.data as Blob;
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

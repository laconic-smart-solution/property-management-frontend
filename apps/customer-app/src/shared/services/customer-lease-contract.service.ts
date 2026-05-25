import { customerInvoiceClient } from "../api/customer-invoice-client";
import { toTnntPageResult } from "../lib/cust-tnnt-page.utils";
import type {
  TnntApiEnvelope,
  TnntLeaseContractDto,
  TnntLeaseContractPageRequest,
  TnntPageResult,
} from "../types/cust-lease-api.types";

function normalizeLeaseContractDto(raw: TnntLeaseContractDto): TnntLeaseContractDto {
  const ext = raw as TnntLeaseContractDto & {
    agreed_payment_amount_thb?: unknown;
  };
  const agreedRaw = ext.agreedPaymentAmountThb ?? ext.agreed_payment_amount_thb;
  if (agreedRaw == null || agreedRaw === "") {
    return raw;
  }
  const n = typeof agreedRaw === "number" ? agreedRaw : Number(agreedRaw);
  if (!Number.isFinite(n)) {
    return raw;
  }
  return { ...raw, agreedPaymentAmountThb: n };
}

export const customerLeaseContractService = {
  /** `GET /api/v1/service-contracts/{id}` → OpenAPI `ServiceContractDto`. */
  getById: async (id: number): Promise<TnntLeaseContractDto> => {
    const res = await customerInvoiceClient.get<TnntApiEnvelope<TnntLeaseContractDto>>(
      `/service-contracts/${id}`,
    );
    return normalizeLeaseContractDto(res.data.data);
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
    const normalized = (Array.isArray(rows) ? rows : []).map((row) =>
      normalizeLeaseContractDto(row),
    );
    return toTnntPageResult(
      normalized,
      res.data.meta,
      { pageNumber: body.pageNumber, pageSize: body.pageSize },
    );
  },
};

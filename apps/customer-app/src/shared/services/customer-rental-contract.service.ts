import { customerInvoiceClient } from "../api/customer-invoice-client";
import { toTnntPageResult } from "../lib/cust-tnnt-page.utils";
import type {
  CustRentalContractDto,
  CustRentalContractPageRequest,
  TnntApiEnvelope,
  TnntPageResult,
} from "../types/cust-rental-api.types";

function normalizeRentalContractDto(raw: CustRentalContractDto): CustRentalContractDto {
  const ext = raw as CustRentalContractDto & {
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

export const customerRentalContractService = {
  getById: async (id: number): Promise<CustRentalContractDto> => {
    const res = await customerInvoiceClient.get<TnntApiEnvelope<CustRentalContractDto>>(
      `/rental-contracts/${id}`,
    );
    return normalizeRentalContractDto(res.data.data);
  },

  getAdditionalFormPdfBlob: async (id: number): Promise<Blob> => {
    const res = await customerInvoiceClient.get(
      `/rental-contracts/${id}/additional-form-pdf`,
      {
        params: { download: "true" },
        responseType: "blob",
        headers: { Accept: "application/pdf" },
      },
    );
    return res.data as Blob;
  },

  myPage: async (
    body: CustRentalContractPageRequest,
  ): Promise<TnntPageResult<CustRentalContractDto>> => {
    const res = await customerInvoiceClient.post<TnntApiEnvelope<CustRentalContractDto[]>>(
      "/rental-contracts/pageable",
      body,
    );
    const rows = res.data.data;
    const normalized = (Array.isArray(rows) ? rows : []).map((row) =>
      normalizeRentalContractDto(row),
    );
    return toTnntPageResult(
      normalized,
      res.data.meta,
      { pageNumber: body.pageNumber ?? 1, pageSize: body.pageSize ?? 50 },
    );
  },
};

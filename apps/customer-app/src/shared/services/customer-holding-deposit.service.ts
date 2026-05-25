import { customerInvoiceClient } from "@customer-app/shared/api/customer-invoice-client";
import { toTnntPageResult } from "@customer-app/shared/lib/cust-tnnt-page.utils";
import type { TnntApiEnvelope, TnntPageResult } from "@customer-app/shared/types/cust-lease-api.types";
import type {
  CustomerHoldingDepositAgreement,
  CustomerHoldingDepositCreateBody,
  CustomerHoldingDepositExtensionBody,
  CustomerHoldingDepositPageFilter,
} from "@customer-app/shared/types/customer-holding-deposit.types";

export const customerHoldingDepositService = {
  pageMine: async (body: {
    pageNumber: number;
    pageSize: number;
    sortBy?: string;
    sortOrder?: "ASC" | "DESC";
    filter?: CustomerHoldingDepositPageFilter;
  }): Promise<TnntPageResult<CustomerHoldingDepositAgreement>> => {
    const res = await customerInvoiceClient.post<
      TnntApiEnvelope<CustomerHoldingDepositAgreement[]>
    >("/holding-deposit-agreements/mine/pageable", {
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
      sortBy: body.sortBy ?? "holdEndDate",
      sortOrder: body.sortOrder ?? "DESC",
      filter: body.filter ?? {},
    });
    const rows = res.data.data;
    return toTnntPageResult(Array.isArray(rows) ? rows : [], res.data.meta, {
      pageNumber: body.pageNumber,
      pageSize: body.pageSize,
    });
  },

  getMineById: async (id: number): Promise<CustomerHoldingDepositAgreement> => {
    const res = await customerInvoiceClient.get<
      TnntApiEnvelope<CustomerHoldingDepositAgreement>
    >(`/holding-deposit-agreements/mine/${id}`);
    return res.data.data;
  },

  addExtension: async (
    id: number,
    body: CustomerHoldingDepositExtensionBody,
  ): Promise<CustomerHoldingDepositAgreement> => {
    const res = await customerInvoiceClient.post<
      TnntApiEnvelope<CustomerHoldingDepositAgreement>
    >(`/holding-deposit-agreements/mine/${id}/extensions`, body);
    return res.data.data;
  },

  createAndSubmit: async (
    body: CustomerHoldingDepositCreateBody,
  ): Promise<CustomerHoldingDepositAgreement> => {
    const res = await customerInvoiceClient.post<
      TnntApiEnvelope<CustomerHoldingDepositAgreement>
    >("/holding-deposit-agreements/mine", body);
    return res.data.data;
  },

  getPdfBlob: async (id: number): Promise<Blob> => {
    const res = await customerInvoiceClient.get(`/holding-deposit-agreements/mine/${id}/pdf`, {
      responseType: "blob",
      headers: { Accept: "application/pdf" },
    });
    return res.data as Blob;
  },
};

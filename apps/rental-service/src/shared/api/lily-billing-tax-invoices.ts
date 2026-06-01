import { lilyApiClient } from "@rental-service/shared/api/lily-http-client";
import type { TaxInvoiceListEntityFilter } from "@rental-service/features/contracts/tax-invoice-rental-contract-link";

export type TaxInvoiceListItem = {
  id: number;
  taxInvoiceNumber: string | null;
  documentDate: string | null;
  customerName: string | null;
  status: string | null;
  grandTotal: string | number | null;
};

type LilyBillingPageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

type LilyBillingApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T | null;
  meta?: LilyBillingPageMeta | null;
};

export async function postTaxInvoicesPageable(body: {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: Partial<TaxInvoiceListEntityFilter> & {
    organizationId?: number;
    status?: string;
    taxInvoiceNumber?: string;
    customerName?: string;
  };
}): Promise<{ data: TaxInvoiceListItem[]; meta: LilyBillingPageMeta | null }> {
  const res = await lilyApiClient.post<LilyBillingApiResponse<TaxInvoiceListItem[]>>(
    "billing/tax-invoices/pageable",
    {
      pageNumber: body.pageNumber ?? 1,
      pageSize: body.pageSize ?? 50,
      sortBy: body.sortBy ?? "documentDate",
      sortOrder: body.sortOrder ?? "DESC",
      filter: body.filter ?? {},
    },
  );
  const payload = res.data;
  if (!payload.success || !payload.data) {
    throw new Error(payload.message || "Failed to load tax invoices");
  }
  return { data: payload.data, meta: (payload.meta as LilyBillingPageMeta) ?? null };
}

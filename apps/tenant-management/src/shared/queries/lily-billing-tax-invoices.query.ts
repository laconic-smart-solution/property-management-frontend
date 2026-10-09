import { useQuery } from "@tanstack/react-query";
import {
  lilyBillingTaxInvoicesService,
  type TaxInvoiceListPageRequest,
} from "@tenant-management/shared/services/lily-billing-tax-invoices.service";

export const billingTaxInvoiceKeys = {
  all: ["tenant-management", "billing-tax-invoices"] as const,
  list: (params: TaxInvoiceListPageRequest) =>
    [...billingTaxInvoiceKeys.all, "list", params] as const,
};

export function useCustomerTaxInvoicesPageableQuery(
  request: TaxInvoiceListPageRequest,
  options: { enabled?: boolean } = {},
) {
  const enabled = options.enabled ?? true;
  return useQuery({
    queryKey: billingTaxInvoiceKeys.list(request),
    queryFn: () => lilyBillingTaxInvoicesService.page(request),
    enabled,
  });
}

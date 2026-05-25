import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customerHoldingDepositService } from "@customer-app/shared/services/customer-holding-deposit.service";
import type {
  CustomerHoldingDepositCreateBody,
  CustomerHoldingDepositExtensionBody,
  CustomerHoldingDepositPageFilter,
} from "@customer-app/shared/types/customer-holding-deposit.types";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

export function useCustomerHoldingDepositsPage(
  params: {
    pageNumber: number;
    pageSize: number;
    filter?: CustomerHoldingDepositPageFilter;
  },
  options?: { enabled?: boolean },
) {
  const bodyKey = JSON.stringify(params);
  return useQuery({
    queryKey: customerKeys.holdingDeposits.page(bodyKey),
    queryFn: () => customerHoldingDepositService.pageMine(params),
    placeholderData: keepPreviousData,
    enabled: options?.enabled !== false,
  });
}

export function useCustomerHoldingDepositDetail(id: number | undefined) {
  return useQuery({
    queryKey: customerKeys.holdingDeposits.detail(id ?? -1),
    queryFn: () => customerHoldingDepositService.getMineById(id!),
    enabled: id != null && Number.isFinite(id) && id > 0,
  });
}

export function useCreateCustomerHoldingDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: CustomerHoldingDepositCreateBody) =>
      customerHoldingDepositService.createAndSubmit(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: customerKeys.holdingDeposits.all() });
    },
  });
}

export function useAddCustomerHoldingDepositExtension() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: CustomerHoldingDepositExtensionBody;
    }) => customerHoldingDepositService.addExtension(id, body),
    onSuccess: (_data, vars) => {
      void qc.invalidateQueries({ queryKey: customerKeys.holdingDeposits.all() });
      void qc.invalidateQueries({
        queryKey: customerKeys.holdingDeposits.detail(vars.id),
      });
    },
  });
}

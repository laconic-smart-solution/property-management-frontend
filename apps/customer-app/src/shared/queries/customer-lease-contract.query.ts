import { useQuery } from "@tanstack/react-query";
import { useCustomerLilyNumericUserId } from "./customer-lily-user.query";
import { customerLeaseContractService } from "../services/customer-lease-contract.service";
import { customerKeys } from "./customer.query-keys";

const DEFAULT_PAGE = { pageNumber: 1, pageSize: 50 };

/**
 * Lists service contracts for the current customer via `POST .../service-contracts/pageable`.
 */
export function useCustomerLeaseContractsPage(
  pageNumber: number = DEFAULT_PAGE.pageNumber,
  pageSize: number = DEFAULT_PAGE.pageSize,
) {
  const { customerUserId, isResolving } = useCustomerLilyNumericUserId();
  const hasCustomerUserId = customerUserId != null;

  const query = useQuery({
    queryKey: customerKeys.leases.list({
      pageNumber,
      pageSize,
      customerUserId: hasCustomerUserId ? customerUserId : undefined,
    }),
    queryFn: () =>
      customerLeaseContractService.myPage({
        pageNumber,
        pageSize,
        sortBy: "contractStartDate",
        sortOrder: "DESC",
        filter: hasCustomerUserId ? { customerUserId } : undefined,
      }),
    enabled: hasCustomerUserId,
  });

  return {
    ...query,
    isLoading: isResolving || query.isLoading,
  };
}

export function useCustomerLeaseContract(contractId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.leases.detail(contractId ?? -1),
    queryFn: () => customerLeaseContractService.getById(contractId!),
    enabled: contractId != null && Number.isFinite(contractId) && contractId > 0,
  });
}
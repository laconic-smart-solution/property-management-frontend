import { useQuery } from "@tanstack/react-query";
import { useCustomerLilyNumericUserId } from "./customer-lily-user.query";
import { customerRentalContractService } from "../services/customer-rental-contract.service";
import { customerKeys } from "./customer.query-keys";

const DEFAULT_PAGE = { pageNumber: 1, pageSize: 50 };

export function useCustomerRentalContractsPage(
  pageNumber: number = DEFAULT_PAGE.pageNumber,
  pageSize: number = DEFAULT_PAGE.pageSize,
) {
  const { customerUserId, isResolving } = useCustomerLilyNumericUserId();
  const hasCustomerUserId = customerUserId != null;

  const query = useQuery({
    queryKey: customerKeys.rentalContracts.list({
      pageNumber,
      pageSize,
      customerUserId: hasCustomerUserId ? customerUserId : undefined,
    }),
    queryFn: () =>
      customerRentalContractService.myPage({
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

export function useCustomerRentalContract(rentalContractId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.rentalContracts.detail(rentalContractId ?? -1),
    queryFn: () => customerRentalContractService.getById(rentalContractId!),
    enabled:
      rentalContractId != null &&
      Number.isFinite(rentalContractId) &&
      rentalContractId > 0,
  });
}

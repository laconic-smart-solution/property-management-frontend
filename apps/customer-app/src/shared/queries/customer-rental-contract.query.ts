import { useQuery } from "@tanstack/react-query";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveCustomerNumericUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerRentalContractService } from "../services/customer-rental-contract.service";
import { customerKeys } from "./customer.query-keys";

const DEFAULT_PAGE = { pageNumber: 1, pageSize: 50 };

export function useCustomerRentalContractsPage(
  pageNumber: number = DEFAULT_PAGE.pageNumber,
  pageSize: number = DEFAULT_PAGE.pageSize,
) {
  const session = useAuthSession();
  const customerUserId = resolveCustomerNumericUserId(session);
  const hasCustomerUserId = customerUserId != null;

  return useQuery({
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

import { useQuery } from "@tanstack/react-query";
import { useAuthSession } from "@customer-app/shared/hooks/useAuthSession";
import { resolveCustomerNumericUserId } from "@customer-app/shared/lib/customer-auth-server-user-id";
import { customerLeaseContractService } from "../services/customer-lease-contract.service";
import { customerKeys } from "./customer.query-keys";

const DEFAULT_PAGE = { pageNumber: 1, pageSize: 50 };

/**
 * Lists service contracts for the current customer user via `POST .../service-contracts/pageable`.
 *
 * Disabled when `session.user.id` is not a positive integer (`resolveCustomerNumericUserId`).
 * In that state TanStack Query keeps `isPending === true` with `fetchStatus === "idle"` —
 * consumers must use `isLoading` (pending + fetching), not bare `isPending`, for loading UI.
 */
export function useCustomerLeaseContractsPage(
  pageNumber: number = DEFAULT_PAGE.pageNumber,
  pageSize: number = DEFAULT_PAGE.pageSize,
) {
  const session = useAuthSession();
  const customerUserId = resolveCustomerNumericUserId(session);
  const hasCustomerUserId = customerUserId != null;

  return useQuery({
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
}

export function useCustomerLeaseContract(contractId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.leases.detail(contractId ?? -1),
    queryFn: () => customerLeaseContractService.getById(contractId!),
    enabled: contractId != null && Number.isFinite(contractId) && contractId > 0,
  });
}
import { useQuery } from "@tanstack/react-query";
import { customerLeaseContractService } from "../services/customer-lease-contract.service";
import { customerKeys } from "./customer.query-keys";

const DEFAULT_PAGE = { pageNumber: 1, pageSize: 50 };

export function useCustomerLeaseContractsPage(
  pageNumber: number = DEFAULT_PAGE.pageNumber,
  pageSize: number = DEFAULT_PAGE.pageSize,
) {
  return useQuery({
    queryKey: customerKeys.leases.list({
      pageNumber,
      pageSize,
      status: "ACTIVE",
    }),
    queryFn: () =>
      customerLeaseContractService.myPage({
        pageNumber,
        pageSize,
        sortBy: "leaseStartDate",
        sortOrder: "DESC",
        filter: { status: "ACTIVE" },
      }),
  });
}

export function useCustomerLeaseContract(contractId: number | undefined) {
  return useQuery({
    queryKey: customerKeys.leases.detail(contractId ?? -1),
    queryFn: () => customerLeaseContractService.getById(contractId!),
    enabled: contractId != null && Number.isFinite(contractId) && contractId > 0,
  });
}

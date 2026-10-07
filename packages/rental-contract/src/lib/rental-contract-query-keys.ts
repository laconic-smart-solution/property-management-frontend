import type { RentalContractPageRequest } from "../types";

export const rentalContractQueryKeys = {
  root: ["rental-contract"] as const,
  rentalContractsPage: (body: RentalContractPageRequest) =>
    [
      ...rentalContractQueryKeys.root,
      "rental-contracts-page",
      body.pageNumber ?? 1,
      body.pageSize ?? 10,
      body.sortBy ?? "",
      body.sortOrder ?? "",
      body.filter?.organizationId ?? "",
      body.filter?.entityType ?? "",
      body.filter?.entityId ?? "",
      body.filter?.customerUserId ?? "",
      body.filter?.customerName ?? "",
      body.filter?.holdingDepositAgreementId ?? "",
      body.filter?.dateFrom ?? "",
      body.filter?.dateTo ?? "",
      body.filter?.startDateFrom ?? "",
      body.filter?.startDateTo ?? "",
      body.filter?.endDateFrom ?? "",
      body.filter?.endDateTo ?? "",
      body.filter?.status ?? "",
    ] as const,
  rentalContract: (id: number | null | undefined) =>
    [...rentalContractQueryKeys.root, "rental-contract", id] as const,
};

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
      body.filter?.holdingDepositAgreementId ?? "",
    ] as const,
  rentalContract: (id: number | null | undefined) =>
    [...rentalContractQueryKeys.root, "rental-contract", id] as const,
};

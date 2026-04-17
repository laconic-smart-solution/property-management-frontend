import type { LeaseContractStatusDto } from "@customer-app/shared/types/cust-lease-api.types";

/** Customer app only surfaces contracts the API marks as active. */
export function isInactiveCustomerLeaseStatus(
  status: LeaseContractStatusDto | undefined,
): status is Exclude<LeaseContractStatusDto, "ACTIVE"> {
  return status !== undefined && status !== "ACTIVE";
}

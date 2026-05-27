/** Deep links from the admin shell. */

export function tenantCustomerDetailPath(userId: number): string {
  return `/tenants/${userId}`;
}

export function rentalContractDetailPath(contractId: number): string {
  return `/rental-service/${contractId}`;
}

export function rentalContractEditPath(contractId: number): string {
  return `/rental-service/${contractId}/edit`;
}

export function contractLinkedEntityDetailPath(
  entityType: string | null | undefined,
  entityId: number | null | undefined,
): string | null {
  if (entityId == null || entityId < 1) {
    return null;
  }
  const t = (entityType ?? "").trim().toUpperCase();
  switch (t) {
    case "PROJECT":
      return `/properties/${entityId}`;
    case "BUILDING":
      return `/properties/buildings/${entityId}`;
    case "FLOOR":
      return `/properties/floors/${entityId}`;
    case "UNIT":
      return `/properties/units/${entityId}`;
    case "CUSTOMER_BOOKING":
      return `/bookings/customer-bookings/${entityId}`;
    default:
      return null;
  }
}

export function adminOrganizationDetailPath(organizationId: number): string {
  return `/organizations/${organizationId}`;
}

export function buildCreateRentalContractSearchParamsFromHda(args: {
  id: number;
  customerUserId?: number | null;
  entityType?: string | null;
  entityId?: number | null;
}): string {
  const params = new URLSearchParams();
  if (args.customerUserId != null && args.customerUserId > 0) {
    params.set("customerUserId", String(args.customerUserId));
  }
  if (args.entityType === "UNIT" && args.entityId != null && args.entityId > 0) {
    params.set("entityType", "UNIT");
    params.set("entityId", String(args.entityId));
  }
  if (args.id > 0) {
    params.set("holdingDepositAgreementId", String(args.id));
  }
  return params.toString();
}

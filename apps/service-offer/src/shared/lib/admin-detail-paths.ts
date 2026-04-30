/** Tenant module customer detail uses Lily user id (see `tnntCustomerService.getById`). */
export function adminTenantCustomerDetailPath(userId: number): string {
  return `/tenants/${userId}`;
}

export function adminServiceOfferDetailPath(serviceOfferId: number): string {
  return `/service-offer/${serviceOfferId}`;
}

export function adminOrganizationDetailPath(organizationId: number): string {
  return `/organizations/${organizationId}`;
}

/**
 * Admin shell paths for contract-linked entities (property / booking / offer modules).
 * Uses flat redirect routes under `/properties` where applicable.
 */
export function adminContractEntityDetailPath(
  entityType: string | null | undefined,
  entityId: number | null | undefined,
): string | null {
  if (entityId == null || entityId < 1) return null;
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
    case "SERVICE_OFFER":
      return `/service-offer/${entityId}`;
    default:
      return null;
  }
}

/** Deep links to other admin shell routes (aligned with `@contract-agreement/shared/lib/admin-shell-paths`). */

export function lilyServiceContractAdminDetailPath(contractId: number): string {
  return `/contracts/${contractId}`;
}

export function lilyRentalContractAdminDetailPath(contractId: number): string {
  return `/rental-service/${contractId}`;
}

/** Service offer detail in the admin shell (same as Contracts & agreements). */
export function serviceOfferDetailPath(serviceOfferId: number): string {
  return `/service-offer/${serviceOfferId}`;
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
    case "SERVICE_OFFER":
      return `/service-offer/${entityId}`;
    default:
      return null;
  }
}

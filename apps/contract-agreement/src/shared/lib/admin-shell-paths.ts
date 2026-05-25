/** Deep links from the admin shell (same conventions as other microfrontends). */

export function tenantCustomerDetailPath(userId: number): string {
  return `/tenants/${userId}`;
}

export function serviceOfferDetailPath(serviceOfferId: number): string {
  return `/service-offer/${serviceOfferId}`;
}

/** Lily service-contract detail in the Contracts & agreements module. */
export function lilyServiceContractAdminDetailPath(contractId: number): string {
  return `/contracts/${contractId}`;
}

/** Edit Lily service contract (additional form answers and core fields). */
export function lilyServiceContractAdminEditPath(contractId: number): string {
  return `/contracts/${contractId}/edit`;
}

/** @deprecated Prefer {@link lilyServiceContractAdminDetailPath}; kept for deep links that still point at service-offer. */
export function lilyServiceContractDetailPath(serviceOfferId: number, contractId: number): string {
  return `/service-offer/${serviceOfferId}/contracts/${contractId}`;
}

/** Scoped property/booking/service entity linked on a contract (admin shell routes). */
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

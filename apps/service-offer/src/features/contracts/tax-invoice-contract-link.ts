import type { ServiceContractDto } from "@repo/contract";

/**
 * Tax invoice create flow only accepts {@code CUSTOMER_BOOKING} and {@code SERVICE_OFFER} today.
 * Property-scoped contracts fall back to billing the parent service offer from the detail route.
 */
export function taxInvoiceNewSearchParams(
  contract: ServiceContractDto,
  serviceOfferId: number,
): string {
  const et = contract.entityType?.trim().toUpperCase() ?? "";
  if (et === "CUSTOMER_BOOKING" || et === "SERVICE_OFFER") {
    return new URLSearchParams({
      entityType: et,
      entityId: String(contract.entityId),
    }).toString();
  }
  return new URLSearchParams({
    entityType: "SERVICE_OFFER",
    entityId: String(serviceOfferId),
  }).toString();
}

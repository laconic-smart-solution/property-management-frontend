import type { ServiceContractDto } from "@repo/contract";

/** Lily polymorphic tax-invoice source — matches billing list filter. */
export type TaxInvoiceListEntityFilter = {
  entityType: "CUSTOMER_BOOKING" | "SERVICE_OFFER" | "MAINTENANCE_TICKET";
  entityId: number;
};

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

/**
 * Primary billing entity for listing tax invoices tied to a contract (same rules as
 * {@link taxInvoiceNewSearchParams}).
 */
export function taxInvoiceListEntityFilterForContract(
  contract: ServiceContractDto,
  fallbackServiceOfferId: number,
): TaxInvoiceListEntityFilter | null {
  const et = contract.entityType?.trim().toUpperCase() ?? "";
  const eid = contract.entityId;
  if (
    (et === "CUSTOMER_BOOKING" || et === "SERVICE_OFFER" || et === "MAINTENANCE_TICKET") &&
    eid != null &&
    eid > 0
  ) {
    return { entityType: et as TaxInvoiceListEntityFilter["entityType"], entityId: eid };
  }
  if (fallbackServiceOfferId > 0) {
    return { entityType: "SERVICE_OFFER", entityId: fallbackServiceOfferId };
  }
  return null;
}

/**
 * All distinct {@code entityType}/{@code entityId} pairs to query so invoices for every catalog
 * offer on a multi-service contract are included, without duplicate rows.
 */
export function taxInvoiceListFiltersForContract(
  contract: ServiceContractDto,
  bundledOfferIds: number[],
  fallbackServiceOfferId: number,
): TaxInvoiceListEntityFilter[] {
  const out: TaxInvoiceListEntityFilter[] = [];
  const seen = new Set<string>();
  const add = (f: TaxInvoiceListEntityFilter | null) => {
    if (!f || f.entityId < 1) return;
    const k = `${f.entityType}:${f.entityId}`;
    if (seen.has(k)) return;
    seen.add(k);
    out.push(f);
  };

  add(taxInvoiceListEntityFilterForContract(contract, fallbackServiceOfferId));
  for (const oid of bundledOfferIds) {
    if (oid > 0) add({ entityType: "SERVICE_OFFER", entityId: oid });
  }
  return out;
}

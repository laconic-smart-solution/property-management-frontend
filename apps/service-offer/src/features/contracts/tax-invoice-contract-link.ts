import type { ServiceContractDto } from "@repo/contract";

/** Lily polymorphic tax-invoice source — matches billing list filter. */
export type TaxInvoiceListEntityFilter = {
  entityType:
    | "CUSTOMER_BOOKING"
    | "SERVICE_OFFER"
    | "MAINTENANCE_TICKET"
    | "SERVICE_CONTRACT";
  entityId: number;
};

/**
 * Opens the tax-invoice wizard linked to this contract ({@code SERVICE_CONTRACT} + contract id).
 * The wizard calls {@code GET /tax-invoices/prefill/contract} to fill catalog line items.
 */
export function taxInvoiceNewSearchParams(contract: ServiceContractDto): string {
  return new URLSearchParams({
    entityType: "SERVICE_CONTRACT",
    entityId: String(contract.id),
    contractId: String(contract.id),
  }).toString();
}

/**
 * Primary billing entity for listing tax invoices tied to a contract (legacy offer / booking /
 * maintenance scope when set on the contract row).
 */
export function taxInvoiceListEntityFilterForContract(
  contract: ServiceContractDto,
  fallbackServiceOfferId: number,
): TaxInvoiceListEntityFilter | null {
  const et = contract.entityType?.trim().toUpperCase() ?? "";
  const eid = contract.entityId;
  if (
    (et === "CUSTOMER_BOOKING" ||
      et === "SERVICE_OFFER" ||
      et === "MAINTENANCE_TICKET") &&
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
 * offer on a multi-service contract are included, without duplicate rows. Always includes
 * {@code SERVICE_CONTRACT} + contract id for invoices saved with that linkage.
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

  add({ entityType: "SERVICE_CONTRACT", entityId: contract.id });
  add(taxInvoiceListEntityFilterForContract(contract, fallbackServiceOfferId));
  for (const oid of bundledOfferIds) {
    if (oid > 0) add({ entityType: "SERVICE_OFFER", entityId: oid });
  }
  return out;
}

import type { RentalContractDto } from "@repo/rental-contract";

/** Lily polymorphic tax-invoice source — matches billing list filter (`InvcTaxInvoiceEntityType`). */
export type TaxInvoiceListEntityFilter = {
  entityType: "RENTAL_CONTRACT";
  entityId: number;
  organizationId?: number;
};

export function taxInvoiceNewSearchParams(contract: RentalContractDto): string {
  return new URLSearchParams({
    entityType: "RENTAL_CONTRACT",
    entityId: String(contract.id),
    contractId: String(contract.id),
  }).toString();
}

export function taxInvoiceListFiltersForRentalContract(
  contract: RentalContractDto,
): TaxInvoiceListEntityFilter[] {
  if (contract.id == null || contract.id < 1) {
    return [];
  }
  return [
    {
      entityType: "RENTAL_CONTRACT",
      entityId: contract.id,
      ...(contract.organizationId != null && contract.organizationId > 0
        ? { organizationId: contract.organizationId }
        : {}),
    },
  ];
}

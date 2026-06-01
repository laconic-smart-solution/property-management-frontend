import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";
import { useCustomerContractLinkedServiceOffers } from "@customer-app/shared/queries/customer-svo-service-offer.query";
import type { CustRentalContractDto } from "@customer-app/shared/types/cust-rental-api.types";
import type { TnntLeaseContractDto } from "@customer-app/shared/types/cust-lease-api.types";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import {
  contractBundledServiceOfferIds,
  contractLinkedUnitId,
  leaseFormDataForContract,
} from "../lib/lease-contract-view";
import { rentalContractLinkedUnitId } from "../lib/rental-contract-view";

function collectUnitIds(
  rentalRows: CustRentalContractDto[],
  serviceRows: TnntLeaseContractDto[],
): number[] {
  const ids = new Set<number>();
  for (const contract of rentalRows) {
    const unitId = rentalContractLinkedUnitId(contract);
    if (unitId != null) ids.add(unitId);
  }
  for (const contract of serviceRows) {
    const form = leaseFormDataForContract(contract);
    const unitId = contractLinkedUnitId(contract, form);
    if (unitId != null) ids.add(unitId);
  }
  return [...ids];
}

function collectServiceOfferIds(serviceRows: TnntLeaseContractDto[]): number[] {
  const ids = new Set<number>();
  for (const contract of serviceRows) {
    for (const id of contractBundledServiceOfferIds(contract)) {
      ids.add(id);
    }
  }
  return [...ids];
}

export function useLeaseListEnrichment(
  rentalRows: CustRentalContractDto[],
  serviceRows: TnntLeaseContractDto[],
) {
  const unitIds = useMemo(
    () => collectUnitIds(rentalRows, serviceRows),
    [rentalRows, serviceRows],
  );
  const serviceOfferIds = useMemo(
    () => collectServiceOfferIds(serviceRows),
    [serviceRows],
  );

  const unitQueries = useQueries({
    queries: unitIds.map((id) => ({
      queryKey: customerKeys.explore.detail(String(id)),
      queryFn: () => prtyUnitService.getById(id),
      staleTime: 60_000,
    })),
  });

  const serviceOfferQueries = useCustomerContractLinkedServiceOffers(serviceOfferIds);

  const unitById = useMemo(() => {
    const map: Record<number, PrtyUnitDto> = {};
    unitIds.forEach((id, index) => {
      const row = unitQueries[index]?.data;
      if (row) map[id] = row;
    });
    return map;
  }, [unitIds, unitQueries]);

  const serviceNameById = useMemo(() => {
    const map: Record<number, string> = {};
    serviceOfferIds.forEach((id, index) => {
      const row = serviceOfferQueries[index]?.data;
      const name = row?.serviceName?.trim();
      if (name) map[id] = name;
    });
    return map;
  }, [serviceOfferIds, serviceOfferQueries]);

  const isLoading =
    unitQueries.some((q) => q.isPending) ||
    serviceOfferQueries.some((q) => q.isPending);

  return { unitById, serviceNameById, isLoading };
}

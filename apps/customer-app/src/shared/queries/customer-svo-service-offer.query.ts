import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";
import { customerKeys } from "./customer.query-keys";
import { customerSvoServiceOfferService } from "../services/customer-svo-service-offer.service";

/**
 * Loads Lily catalog details for each service-offer id linked to a contract
 * ({@link TnntLeaseContractDto.serviceIds} / legacy {@link TnntLeaseContractDto.serviceId}).
 */
export function useCustomerContractLinkedServiceOffers(offerIds: number[] | undefined) {
  const ids = useMemo(
    () => [...new Set((offerIds ?? []).filter((id) => typeof id === "number" && id > 0))],
    [offerIds],
  );

  return useQueries({
    queries: ids.map((id) => ({
      queryKey: customerKeys.svo.serviceOffer(id),
      queryFn: () => customerSvoServiceOfferService.getById(id),
      enabled: ids.length > 0,
      staleTime: 60_000,
    })),
  });
}

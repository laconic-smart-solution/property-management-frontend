import { useQueries } from "@tanstack/react-query";
import { useMemo } from "react";
import { createContractApis, type ContractApis } from "../api/create-contract-apis";
import type { SvoServiceOfferDetailForContract } from "../types/svo-service-offer-detail.types";

export const svoOfferDetailKeys = {
  detail: (id: number) => ["lily", "svo", "service-offer", id] as const,
};

export function useSvoServiceOffersDetails(
  serviceOfferIds: number[],
  apis?: ContractApis,
) {
  const client = useMemo(() => apis ?? createContractApis(), [apis]);
  const ids = useMemo(
    () => [...new Set(serviceOfferIds.filter((id) => id > 0))],
    [serviceOfferIds],
  );

  const queries = useQueries({
    queries: ids.map((id) => ({
      queryKey: svoOfferDetailKeys.detail(id),
      queryFn: () => client.getServiceOfferDetail(id),
      enabled: id > 0,
      staleTime: 60_000,
    })),
  });

  const offers: SvoServiceOfferDetailForContract[] = useMemo(() => {
    const byId = new Map<number, SvoServiceOfferDetailForContract>();
    for (const q of queries) {
      if (q.data) {
        byId.set(q.data.id, q.data);
      }
    }
    return ids.map((id) => byId.get(id)).filter((o): o is SvoServiceOfferDetailForContract => o != null);
  }, [queries, ids]);

  const isLoading = queries.some((q) => q.isLoading);
  const isFetching = queries.some((q) => q.isFetching);

  return { offers, isLoading, isFetching, queries };
}

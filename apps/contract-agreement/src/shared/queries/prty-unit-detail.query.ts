import { useQuery } from "@tanstack/react-query";
import { getPrtyUnitById } from "@contract-agreement/shared/api/lily-prty-api";

export const prtyUnitDetailQueryKeys = {
  root: ["contract-agreement", "prty-unit-detail"] as const,
  byId: (id: number) => [...prtyUnitDetailQueryKeys.root, id] as const,
};

export function usePrtyUnitDetail(unitId: number | null | undefined) {
  const id = unitId != null && unitId > 0 ? unitId : null;
  return useQuery({
    queryKey: id != null ? prtyUnitDetailQueryKeys.byId(id) : prtyUnitDetailQueryKeys.root,
    queryFn: () => getPrtyUnitById(id!),
    enabled: id != null,
    staleTime: 60_000,
  });
}

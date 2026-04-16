import { useQuery } from "@tanstack/react-query";
import { tnntPrtyUnitService } from "@tenant-management/shared/services/tnnt-prty-unit.service";

export const tnntPrtyUnitQueryKeys = {
  all: ["tnnt", "prty", "units"] as const,
  page: (search: string) =>
    [...tnntPrtyUnitQueryKeys.all, "page", search] as const,
};

export function useTnntPrtyUnitsPageableSearch(search: string, enabled = true) {
  const normalized = search.trim();

  return useQuery({
    queryKey: tnntPrtyUnitQueryKeys.page(normalized),
    queryFn: () =>
      tnntPrtyUnitService.page({
        pageNumber: 1,
        pageSize: 20,
        sortBy: "id",
        sortOrder: "DESC",
        filter: normalized
          ? {
              name: normalized,
            }
          : undefined,
      }),
    enabled,
  });
}

import { useInfiniteQuery } from "@tanstack/react-query";
import type { ServiceContractPropertyEntityType } from "@repo/contract";
import {
  postPrtyBuildingsPageable,
  postPrtyFloorsPageable,
  postPrtyProjectsPageable,
  postPrtyUnitsPageable,
} from "@contract-agreement/shared/api/lily-prty-api";

export const lilyPrtyEntityQueryKeys = {
  root: ["lily", "prty", "contract-entity"] as const,
  infinite: (kind: ServiceContractPropertyEntityType, search: string) =>
    [...lilyPrtyEntityQueryKeys.root, kind, search] as const,
};

const PAGE_SIZE = 20;

function filterForKind(
  kind: ServiceContractPropertyEntityType,
  q: string,
): Record<string, string | undefined> {
  const t = q.trim();
  switch (kind) {
    case "PROJECT":
      return t ? { name: t } : {};
    case "BUILDING":
      return t ? { name: t } : {};
    case "FLOOR":
      return t ? { displayName: t } : {};
    case "UNIT":
      return t ? { keyword: t } : {};
    default:
      return {};
  }
}

export function usePrtyContractEntityInfiniteSearch(
  kind: ServiceContractPropertyEntityType,
  debouncedSearch: string,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const q = debouncedSearch.trim();
  const filter = filterForKind(kind, q);

  return useInfiniteQuery({
    queryKey: lilyPrtyEntityQueryKeys.infinite(kind, q),
    queryFn: async ({ pageParam }) => {
      const body = {
        pageNumber: pageParam,
        pageSize: PAGE_SIZE,
        sortOrder: "ASC" as const,
        filter,
      };
      switch (kind) {
        case "PROJECT":
          return postPrtyProjectsPageable(body);
        case "BUILDING":
          return postPrtyBuildingsPageable(body);
        case "FLOOR":
          return postPrtyFloorsPageable(body);
        case "UNIT":
          return postPrtyUnitsPageable(body);
        default:
          return { items: [], meta: null };
      }
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      const loadedPages = allPages.length;
      const meta = lastPage.meta;
      if (meta?.totalPages != null && loadedPages >= meta.totalPages) {
        return undefined;
      }
      if (lastPage.items.length === 0) return undefined;
      if (meta?.totalPages == null && lastPage.items.length < PAGE_SIZE) {
        return undefined;
      }
      return loadedPages + 1;
    },
    enabled,
  });
}

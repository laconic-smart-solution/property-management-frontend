import { useInfiniteQuery } from "@tanstack/react-query";
import { svoPageable } from "@service-offer/shared/api/svo-lily-api";
import { buildSvoOfferComboboxFilter } from "@service-offer/shared/lib/service-offer-combobox-filter";

export const svoServiceOffersInfiniteKeys = {
  root: ["lily", "svo", "service-offers"] as const,
  infiniteSearch: (trimmedQuery: string) =>
    [...svoServiceOffersInfiniteKeys.root, "pageable-infinite", trimmedQuery] as const,
};

const PAGE_SIZE = 20;

export function useSvoServiceOffersInfiniteSearch(debouncedSearch: string, options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  const q = debouncedSearch.trim();

  return useInfiniteQuery({
    queryKey: svoServiceOffersInfiniteKeys.infiniteSearch(q),
    queryFn: ({ pageParam }) =>
      svoPageable({
        pageNumber: pageParam,
        pageSize: PAGE_SIZE,
        sortBy: "updatedAt",
        sortOrder: "DESC",
        filter: buildSvoOfferComboboxFilter(q),
      }),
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

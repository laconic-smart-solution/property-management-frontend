import { useInfiniteQuery } from "@tanstack/react-query";
import { fetchDocumentTypesPageable } from "../api/document-type-pageable";
import { documentManagerKeys } from "../query-keys";

const DOCUMENT_TYPE_PAGE_SIZE = 20;

export type UseDocumentTypesInfiniteSearchOptions = {
  enabled?: boolean;
  prtyApiOrigin: string;
  getAccessToken: () => string | null | undefined;
};

/** Server-side name search (`filter.type`) with accumulated pages — mirrors `usePrtyUnitTypesInfiniteSearch`. */
export function useDocumentTypesInfiniteSearch(
  debouncedNameQuery: string,
  options: UseDocumentTypesInfiniteSearchOptions,
) {
  const q = debouncedNameQuery.trim();

  return useInfiniteQuery({
    queryKey: documentManagerKeys.documentTypeInfinite(
      options.prtyApiOrigin,
      q,
    ),
    queryFn: ({ pageParam }) =>
      fetchDocumentTypesPageable({
        prtyApiOrigin: options.prtyApiOrigin,
        getAccessToken: options.getAccessToken,
        pageNumber: pageParam,
        pageSize: DOCUMENT_TYPE_PAGE_SIZE,
        typeSearch: q || undefined,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.items.length < DOCUMENT_TYPE_PAGE_SIZE) return undefined;
      return allPages.length + 1;
    },
    enabled: options.enabled ?? true,
  });
}

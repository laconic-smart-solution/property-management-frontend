import { useInfiniteQuery } from "@tanstack/react-query";
import type { AnnouncementEntityType } from "@communication-notification/shared/types/comm-api.types";
import {
  postPrtyBuildingsPageable,
  postPrtyFloorsPageable,
  postPrtyProjectsPageable,
  postPrtyUnitsPageable,
} from "@communication-notification/shared/api/lily-prty-api";

const PAGE_SIZE = 20;

function filterForKind(
  kind: AnnouncementEntityType,
  q: string,
): Record<string, string | undefined> {
  const text = q.trim();
  switch (kind) {
    case "PROJECT":
      return text ? { name: text } : {};
    case "BUILDING":
      return text ? { name: text } : {};
    case "FLOOR":
      return text ? { displayName: text } : {};
    case "UNIT":
      return text ? { keyword: text } : {};
    default:
      return {};
  }
}

export function useCommEntityInfiniteSearch(
  kind: AnnouncementEntityType,
  debouncedSearch: string,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const q = debouncedSearch.trim();
  const filter = filterForKind(kind, q);

  return useInfiniteQuery({
    queryKey: ["comm", "prty-entity", kind, q],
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


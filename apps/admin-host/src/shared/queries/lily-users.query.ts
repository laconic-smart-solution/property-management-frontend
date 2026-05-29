import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { getLilyUserById, postLilyUsersPageable } from "@/shared/api/lily-users-api";

export const lilyUsersQueryKeys = {
  root: ["lily", "users"] as const,
  infiniteSearch: (trimmedQuery: string, organizationId: number | null) =>
    [...lilyUsersQueryKeys.root, "pageable-infinite", trimmedQuery, organizationId] as const,
  byId: (id: number) => [...lilyUsersQueryKeys.root, "by-id", id] as const,
};

const PAGE_SIZE = 20;

/** Build filter from combobox search: `@` → email partial match; otherwise username partial match. */
export function lilyUserSearchFilter(search: string): {
  email?: string;
  username?: string;
} {
  const q = search.trim();
  if (!q) return {};
  if (q.includes("@")) {
    return { email: q };
  }
  return { username: q };
}

export function useLilyUserById(userId: number | null | undefined) {
  const id = userId != null && userId > 0 ? userId : null;
  return useQuery({
    queryKey: id != null ? lilyUsersQueryKeys.byId(id) : [...lilyUsersQueryKeys.root, "by-id", null],
    queryFn: () => getLilyUserById(id!),
    enabled: id != null,
    staleTime: 60_000,
  });
}

export function useLilyUsersInfiniteSearch(
  debouncedSearch: string,
  options: { enabled?: boolean; organizationId?: number | null } = {},
) {
  const { enabled = true, organizationId = null } = options;
  const orgKey = organizationId != null && organizationId > 0 ? organizationId : null;
  const q = debouncedSearch.trim();

  return useInfiniteQuery({
    queryKey: lilyUsersQueryKeys.infiniteSearch(q, orgKey),
    queryFn: ({ pageParam }) =>
      postLilyUsersPageable(
        {
          pageNumber: pageParam,
          pageSize: PAGE_SIZE,
          sortBy: "username",
          sortOrder: "ASC",
          filter: lilyUserSearchFilter(q),
        },
        { organizationId: orgKey },
      ),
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

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@repo/auth-ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  fetchMyFavoriteModules,
  updateMyFavoriteModules,
} from "./api/favorite-modules-client";

const STORAGE_PREFIX = "pms_admin_fav_modules_";

function getStorageKey(userId: string | number | undefined): string {
  return `${STORAGE_PREFIX}${userId ?? "anonymous"}`;
}

function readStoredFavorites(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredFavorites(key: string, list: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch (error) {
    console.warn("Failed to write favorites to localStorage:", error);
  }
}

export function useFavoriteModules() {
  const queryClient = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const session = useMemo(() => authUser ?? readSessionFromCookies()?.user, [authUser]);
  const userId = session?.id ?? session?.email ?? "default";
  const storageKey = useMemo(() => getStorageKey(userId), [userId]);

  const localCacheRef = useRef<string[]>(readStoredFavorites(storageKey));

  const queryKey = useMemo(() => ["me", "favorite-modules", userId], [userId]);

  const { data: serverFavorites, isLoading } = useQuery<string[]>({
    queryKey,
    queryFn: async () => {
      const serverList = await fetchMyFavoriteModules();
      // If backend returns non-empty, update local cache
      if (serverList.length > 0) {
        writeStoredFavorites(storageKey, serverList);
        localCacheRef.current = serverList;
        return serverList;
      }
      // If backend is empty but local storage has favorites (e.g. migration/first sync), sync local to backend
      const local = readStoredFavorites(storageKey);
      if (local.length > 0) {
        void updateMyFavoriteModules(local);
        return local;
      }
      return [];
    },
    initialData: () => readStoredFavorites(storageKey),
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: Boolean(userId),
  });

  const favoritesList = serverFavorites ?? localCacheRef.current ?? [];

  const favoriteSet = useMemo(() => new Set<string>(favoritesList), [favoritesList]);

  const mutation = useMutation({
    mutationFn: async (nextList: string[]) => {
      return updateMyFavoriteModules(nextList);
    },
    onMutate: async (nextList: string[]) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<string[]>(queryKey) ?? [];
      queryClient.setQueryData<string[]>(queryKey, nextList);
      writeStoredFavorites(storageKey, nextList);
      localCacheRef.current = nextList;
      return { previous };
    },
    onError: (_err, _nextList, context) => {
      if (context?.previous) {
        queryClient.setQueryData<string[]>(queryKey, context.previous);
        writeStoredFavorites(storageKey, context.previous);
        localCacheRef.current = context.previous;
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const isFavorite = useCallback(
    (moduleId: string): boolean => {
      return favoriteSet.has(moduleId);
    },
    [favoriteSet],
  );

  const toggleFavorite = useCallback(
    (moduleId: string) => {
      if (!moduleId) return;
      const next = favoriteSet.has(moduleId)
        ? favoritesList.filter((id) => id !== moduleId)
        : [...favoritesList, moduleId];
      mutation.mutate(next);
    },
    [favoriteSet, favoritesList, mutation],
  );

  useEffect(() => {
    localCacheRef.current = readStoredFavorites(storageKey);
  }, [storageKey]);

  return {
    favoriteIds: favoritesList,
    isFavorite,
    toggleFavorite,
    isLoading,
  };
}

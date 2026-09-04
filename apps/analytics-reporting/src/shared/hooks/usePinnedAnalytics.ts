import { useCallback, useEffect, useMemo, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@repo/auth-ui";
import { readSessionFromCookies } from "@repo/auth-shared";
import {
  fetchMyPinnedAnalytics,
  updateMyPinnedAnalytics,
} from "@repo/admin-access";

const STORAGE_PREFIX = "pms_admin_pinned_analytics_";

function getStorageKey(userId: string | number | undefined): string {
  return `${STORAGE_PREFIX}${userId ?? "anonymous"}`;
}

function readStoredPinned(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredPinned(key: string, list: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(list));
    // Dispatch custom event so cross-component / cross-app listeners update immediately
    window.dispatchEvent(new CustomEvent("pms:pinned-analytics-updated", { detail: list }));
  } catch (error) {
    console.warn("Failed to write pinned analytics to localStorage:", error);
  }
}

export function usePinnedAnalytics() {
  const queryClient = useQueryClient();
  const authUser = useAuthStore((s) => s.user);
  const session = useMemo(() => authUser ?? readSessionFromCookies()?.user, [authUser]);
  const userId = session?.id ?? session?.email ?? "default";
  const storageKey = useMemo(() => getStorageKey(userId), [userId]);

  const localCacheRef = useRef<string[]>(readStoredPinned(storageKey));
  const queryKey = useMemo(() => ["me", "pinned-analytics", userId], [userId]);

  const { data: serverPinned, isLoading } = useQuery<string[]>({
    queryKey,
    queryFn: async () => {
      const serverList = await fetchMyPinnedAnalytics();
      if (serverList.length > 0) {
        writeStoredPinned(storageKey, serverList);
        localCacheRef.current = serverList;
        return serverList;
      }
      const local = readStoredPinned(storageKey);
      if (local.length > 0) {
        void updateMyPinnedAnalytics(local);
        return local;
      }
      return [];
    },
    initialData: () => readStoredPinned(storageKey),
    staleTime: 1000 * 60 * 5, // 5 minutes
    enabled: Boolean(userId),
  });

  const pinnedList = serverPinned ?? localCacheRef.current ?? [];
  const pinnedSet = useMemo(() => new Set<string>(pinnedList), [pinnedList]);

  const mutation = useMutation({
    mutationFn: async (nextList: string[]) => {
      return updateMyPinnedAnalytics(nextList);
    },
    onMutate: async (nextList: string[]) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<string[]>(queryKey) ?? [];
      queryClient.setQueryData<string[]>(queryKey, nextList);
      writeStoredPinned(storageKey, nextList);
      localCacheRef.current = nextList;
      return { previous };
    },
    onError: (_err, _nextList, context) => {
      if (context?.previous) {
        queryClient.setQueryData<string[]>(queryKey, context.previous);
        writeStoredPinned(storageKey, context.previous);
        localCacheRef.current = context.previous;
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const isPinned = useCallback(
    (widgetId: string): boolean => {
      return pinnedSet.has(widgetId);
    },
    [pinnedSet],
  );

  const togglePin = useCallback(
    (widgetId: string) => {
      if (!widgetId) return;
      const next = pinnedSet.has(widgetId)
        ? pinnedList.filter((id) => id !== widgetId)
        : [...pinnedList, widgetId];
      mutation.mutate(next);
    },
    [pinnedSet, pinnedList, mutation],
  );

  const clearAllPinned = useCallback(() => {
    mutation.mutate([]);
  }, [mutation]);

  const reorderPinned = useCallback(
    (nextList: string[]) => {
      mutation.mutate(nextList);
    },
    [mutation],
  );

  useEffect(() => {
    const handleCustomSync = (e: Event) => {
      const customEvent = e as CustomEvent<string[]>;
      if (Array.isArray(customEvent.detail)) {
        localCacheRef.current = customEvent.detail;
        queryClient.setQueryData(queryKey, customEvent.detail);
      }
    };
    window.addEventListener("pms:pinned-analytics-updated", handleCustomSync);
    return () => window.removeEventListener("pms:pinned-analytics-updated", handleCustomSync);
  }, [queryClient, queryKey]);

  useEffect(() => {
    localCacheRef.current = readStoredPinned(storageKey);
  }, [storageKey]);

  return {
    pinnedIds: pinnedList,
    isPinned,
    togglePin,
    clearAllPinned,
    reorderPinned,
    isLoading,
  };
}

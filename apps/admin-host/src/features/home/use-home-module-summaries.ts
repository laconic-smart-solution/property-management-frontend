import { useEffect, useMemo, useState } from "react";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import {
  ADMIN_ORGANIZATION_SELECTION_CHANGED,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import type { ModuleId } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { getDummyHomeModuleSummary } from "@/features/home/home-module-summary.dummy";
import { fetchHomeModuleSummary } from "@/features/home/home-module-summary.service";

export const homeModuleSummaryKeys = {
  root: ["home", "module-summaries"] as const,
  byModule: (moduleId: string, organizationId: string) =>
    [...homeModuleSummaryKeys.root, organizationId, moduleId] as const,
};

export type HomeModuleSummaryQueryState = {
  summary?: HomeModuleSummary;
  /** True while showing optimistic seed before first successful fetch. */
  isOptimistic: boolean;
  /** True while a live request is in flight (including background refetch). */
  isFetching: boolean;
};

/**
 * Loads live analytics for home module cards.
 * Optimistic seeds render immediately via `placeholderData`; org switches invalidate.
 */
export function useHomeModuleSummaries(
  moduleIds: readonly ModuleId[],
): Record<string, HomeModuleSummaryQueryState> {
  const queryClient = useQueryClient();
  const [organizationId, setOrganizationId] = useState(
    () => readOrganizationIdFromCookie() ?? "",
  );

  useEffect(() => {
    const onOrgChange = () => {
      setOrganizationId(readOrganizationIdFromCookie() ?? "");
      void queryClient.invalidateQueries({
        queryKey: homeModuleSummaryKeys.root,
      });
    };
    window.addEventListener(ADMIN_ORGANIZATION_SELECTION_CHANGED, onOrgChange);
    return () =>
      window.removeEventListener(
        ADMIN_ORGANIZATION_SELECTION_CHANGED,
        onOrgChange,
      );
  }, [queryClient]);

  const results = useQueries({
    queries: moduleIds.map((moduleId) => ({
      queryKey: homeModuleSummaryKeys.byModule(moduleId, organizationId),
      queryFn: () => fetchHomeModuleSummary(moduleId),
      placeholderData: () => getDummyHomeModuleSummary(moduleId),
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    })),
  });

  return useMemo(() => {
    const map: Record<string, HomeModuleSummaryQueryState> = {};
    moduleIds.forEach((moduleId, index) => {
      const q = results[index];
      map[moduleId] = {
        summary: q?.data ?? getDummyHomeModuleSummary(moduleId),
        isOptimistic: Boolean(q?.isPlaceholderData),
        isFetching: Boolean(q?.isFetching),
      };
    });
    return map;
  }, [moduleIds, results]);
}

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ADMIN_ORGANIZATION_SELECTION_CHANGED,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import type { ModuleId } from "@/modules";
import type { HomeModuleSummary } from "@/features/home/home-module-summary.types";
import { getDummyHomeModuleSummary } from "@/features/home/home-module-summary.dummy";
import { fetchAllHomeModuleSummaries } from "@/features/home/home-module-summary.service";

export const homeModuleSummaryKeys = {
  root: ["home", "module-summaries"] as const,
  byOrg: (organizationId: string) =>
    [...homeModuleSummaryKeys.root, organizationId] as const,
};

export type HomeModuleSummaryQueryState = {
  summary?: HomeModuleSummary;
  /** True while showing optimistic seed before first successful fetch. */
  isOptimistic: boolean;
  /** True while a live request is in flight (including background refetch). */
  isFetching: boolean;
};

/**
 * Loads live analytics for home module cards from one dashboard API.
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

  const placeholderSummaries = useMemo(() => {
    const map: Partial<Record<ModuleId, HomeModuleSummary>> = {};
    for (const id of moduleIds) {
      const dummy = getDummyHomeModuleSummary(id);
      if (dummy) map[id] = dummy;
    }
    return map;
  }, [moduleIds]);

  const query = useQuery({
    queryKey: homeModuleSummaryKeys.byOrg(organizationId),
    queryFn: fetchAllHomeModuleSummaries,
    placeholderData: placeholderSummaries,
    staleTime: 60_000,
    gcTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
    enabled: Boolean(organizationId),
  });

  return useMemo(() => {
    const map: Record<string, HomeModuleSummaryQueryState> = {};
    const live = query.data ?? {};
    moduleIds.forEach((moduleId) => {
      const summary =
        live[moduleId] ??
        getDummyHomeModuleSummary(moduleId) ??
        undefined;
      map[moduleId] = {
        summary,
        isOptimistic: Boolean(query.isPlaceholderData),
        isFetching: Boolean(query.isFetching),
      };
    });
    return map;
  }, [moduleIds, query.data, query.isPlaceholderData, query.isFetching]);
}

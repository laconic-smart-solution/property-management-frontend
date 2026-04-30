import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { rbacModulesCatalogToSidebarNav } from "@/modules/organization-module-nav";
import { organizationModuleService } from "@/shared/services/organization-module.service";

export const availableOrgModulesQueryKey = (organizationId: number) =>
  ["available-org-modules", organizationId] as const;

export type UseAvailableModulesResult = ReturnType<typeof useAvailableModules>;

/**
 * Loads the module catalog for the org (`POST /module/pageable` with `filter.organizationId`).
 * Each row has `id`, `name`, `associated` — see {@link rbacModulesCatalogToSidebarNav}.
 *
 * @param organizationId Active Lily organization id (e.g. from org cookie). Query is disabled when missing.
 */
export function useAvailableModules(organizationId: number | null | undefined) {
  const query = useQuery({
    queryKey:
      organizationId != null && organizationId > 0
        ? availableOrgModulesQueryKey(organizationId)
        : ["available-org-modules", "none"],
    queryFn: () =>
      organizationModuleService.listModulesForOrganization(organizationId!),
    enabled: typeof organizationId === "number" && organizationId > 0,
  });

  const derived = useMemo(
    () => rbacModulesCatalogToSidebarNav(query.data ?? []),
    [query.data],
  );

  const sidebarNavItems = useMemo(
    () => [...derived.mainNavItems, ...derived.lowerNavItems],
    [derived.mainNavItems, derived.lowerNavItems],
  );

  const { data: modules, ...queryRest } = query;

  return {
    ...queryRest,
    data: modules,
    modules,
    /** Full catalog (all rows, including `associated: false`). */
    catalog: derived.catalog,
    mainNavItems: derived.mainNavItems,
    lowerNavItems: derived.lowerNavItems,
    unmappedModules: derived.unmappedModules,
    /** @deprecated Use {@link unmappedModules} (same data). */
    unmappedAssignments: derived.unmappedModules,
    sidebarNavItems,
  };
}

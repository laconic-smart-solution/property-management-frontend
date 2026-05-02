import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import type { ModuleId } from "./module-ids";
import { rbacCatalogToAllowedModuleIds } from "./organization-module-nav";
import { organizationModuleService } from "@/shared/services/organization-module.service";

function parseOrganizationIdFromCookie(): number | null {
  const raw = readOrganizationIdFromCookie();
  if (!raw || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isFinite(id) && id > 0 ? id : null;
}

/**
 * Loads org-scoped modules via `POST /module/pageable` with `filter.organizationId`
 * (OpenAPI `ModulePageRequest` / `RbacModuleDto`). Rows with `associated === true`
 * map to {@link ModuleId} values for routing and sidebar.
 */
export async function fetchAllowedModules(): Promise<ModuleId[]> {
  const organizationId = parseOrganizationIdFromCookie();
  if (organizationId == null) return [];

  const modules =
    await organizationModuleService.listModulesForOrganization(organizationId);
  return rbacCatalogToAllowedModuleIds(modules);
}

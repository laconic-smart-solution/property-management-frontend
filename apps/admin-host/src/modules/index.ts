export {
  ModuleId,
  ALL_GATED_MODULE_IDS,
  ALL_KNOWN_MODULES_FOR_ROUTING,
} from "./module-ids";
export { fetchAllowedModules } from "./fetch-allowed-modules";
export {
  MODULE_NAV_ITEMS,
  filterNavItemsForAllowedModules,
  createAdminRouteObjects,
  isModuleAllowed,
} from "./module-registry";
export {
  buildSidebarDomainSections,
  buildSidebarNavEntries,
  SIDEBAR_NAV_GROUPS,
} from "./sidebar-nav-structure";
export type {
  SidebarDomainSection,
  SidebarNavEntry,
  SidebarNavGroup,
  SidebarNavLink,
} from "./sidebar-nav-structure";
export type { ModuleNavItem } from "./module-registry";
export {
  ModuleAuthorizationProvider,
  useModuleAuthorization,
} from "./ModuleAuthorizationContext";
export {
  PermissionAuthorizationProvider,
  RequirePermission,
  usePermissionAuthorization,
} from "@repo/admin-access";
export {
  organizationAssignmentsToSidebarNav,
  rbacCatalogToAllowedModuleIds,
  rbacModulesCatalogToSidebarNav,
  RBAC_MODULE_ID_TO_SLUG,
} from "./organization-module-nav";

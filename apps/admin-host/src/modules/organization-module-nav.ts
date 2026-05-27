import { Package } from "lucide-react";
import type {
  OrganizationModuleDto,
  RbacModuleDto,
} from "@/shared/types/rbac-module.types";
import { MODULE_NAV_ITEMS, type ModuleNavItem } from "./module-registry";
import { ModuleId, type ModuleId as ModuleSlug } from "./module-ids";

/**
 * Numeric `RbacModuleDto.id` from Lily ↔ admin-host {@link ModuleId} slug.
 * Align with RBAC catalog (`POST /module/pageable`).
 * Add e.g. `24: ModuleId.ContractAgreement` when the Contracts & Agreements catalog row exists.
 */
export const RBAC_MODULE_ID_TO_SLUG: Partial<Record<number, ModuleSlug>> = {
  1: ModuleId.PropertyManagement,
  2: ModuleId.Bookings,
  /** Legacy / alternate catalog id */
  3: ModuleId.Tenants,
  4: ModuleId.Maintenance,
  5: ModuleId.Communications,
  6: ModuleId.Analytics,
  7: ModuleId.Billing,
  8: ModuleId.Documents,
  /** Users — members & directory (`/tenants`), Lily module name "Users" */
  9: ModuleId.Tenants,
  10: ModuleId.Integrations,
  11: ModuleId.Core,
  21: ModuleId.ServiceOffer,
  22: ModuleId.AdditionalForms,
  /** User Access Control — roles & permissions (`/users/roles`) */
  23: ModuleId.Users,
};

/** API `name` (lowercase) when it does not match a {@link ModuleNavItem} label. */
const API_MODULE_NAME_TO_SLUG: Record<string, ModuleSlug> = {
  "analytics & reporting": ModuleId.Analytics,
  "property management": ModuleId.PropertyManagement,
  "booking & reservation": ModuleId.Bookings,
  "tenant & customer": ModuleId.Tenants,
  users: ModuleId.Tenants,
  "billing & payment": ModuleId.Billing,
  "maintenance & service": ModuleId.Maintenance,
  "communication & notification": ModuleId.Communications,
  documents: ModuleId.Documents,
  "document management": ModuleId.Documents,
  "user management": ModuleId.Tenants,
  "user access control": ModuleId.Users,
  "user & access control": ModuleId.Users,
  "additional form": ModuleId.AdditionalForms,
  "integration & api": ModuleId.Integrations,
  core: ModuleId.Core,
  "service offer": ModuleId.ServiceOffer,
  /** Lily RBAC catalog module name (`permissions.json`) */
  services: ModuleId.ServiceOffer,
  "company services": ModuleId.ServiceOffer,
  "rental service": ModuleId.RentalService,
  organizations: ModuleId.Organizations,
  "contracts & agreements": ModuleId.ContractAgreement,
  "contract & agreement": ModuleId.ContractAgreement,
  "holding deposit agreements": ModuleId.HoldingDepositAgreement,
  "holding deposit agreement": ModuleId.HoldingDepositAgreement,
};

/** Resolved lazily so this module can load during `module-registry` init (circular import). */
function moduleNavOrderIndex(slug: ModuleSlug): number {
  const i = MODULE_NAV_ITEMS.findIndex((item) => item.moduleId === slug);
  return i === -1 ? 999 : i;
}

function inferSlugFromCatalogModule(m: RbacModuleDto): ModuleSlug | undefined {
  const byId = RBAC_MODULE_ID_TO_SLUG[m.id];
  if (byId) return byId;

  const key = m.name?.trim().toLowerCase() ?? "";
  if (key && API_MODULE_NAME_TO_SLUG[key]) return API_MODULE_NAME_TO_SLUG[key];

  const byLabel = MODULE_NAV_ITEMS.find(
    (i) => i.label.toLowerCase() === key,
  )?.moduleId;
  return byLabel;
}

/**
 * From `POST /module/pageable`: allowed {@link ModuleId} values for rows with
 * `associated === true` and a resolvable slug (same inference as sidebar catalog).
 */
export function rbacCatalogToAllowedModuleIds(
  modules: RbacModuleDto[],
): ModuleSlug[] {
  const seen = new Set<ModuleSlug>();
  const out: ModuleSlug[] = [];

  for (const m of modules) {
    if (m.associated !== true) continue;
    const slug = inferSlugFromCatalogModule(m);
    if (slug == null || slug === ModuleId.Core) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }

  return out;
}

/**
 * Resolves a nav row for the sidebar. {@link ModuleId.Core} has no menu entry.
 * {@link ModuleId.Integrations} uses the same target as {@link PLACEHOLDER_ROUTES} (not in MODULE_NAV_ITEMS).
 */
function navItemForSlug(slug: ModuleSlug): ModuleNavItem | null {
  if (slug === ModuleId.Core) return null;

  const fromRegistry = MODULE_NAV_ITEMS.find((i) => i.moduleId === slug);
  if (fromRegistry) return fromRegistry;

  if (slug === ModuleId.Integrations) {
    return {
      moduleId: ModuleId.Integrations,
      to: "/integrations",
      label: "Integration & API",
      icon: Package,
      section: "main",
    };
  }

  return null;
}

/**
 * From `POST /module/pageable` with `filter.organizationId`: rows include `id`, `name`, `associated`.
 * Only `associated === true` entries become sidebar items (plus successful slug resolution).
 */
export function rbacModulesCatalogToSidebarNav(modules: RbacModuleDto[]): {
  mainNavItems: ModuleNavItem[];
  lowerNavItems: ModuleNavItem[];
  catalog: RbacModuleDto[];
  unmappedModules: RbacModuleDto[];
} {
  const associated = modules.filter((m) => m.associated === true);
  const seen = new Set<ModuleSlug>();
  const resolved: ModuleNavItem[] = [];
  const unmapped: RbacModuleDto[] = [];

  for (const m of associated) {
    const slug = inferSlugFromCatalogModule(m);
    if (!slug) {
      unmapped.push(m);
      continue;
    }
    const nav = navItemForSlug(slug);
    if (!nav) {
      unmapped.push(m);
      continue;
    }
    if (seen.has(nav.moduleId)) continue;
    seen.add(nav.moduleId);
    resolved.push(nav);
  }

  resolved.sort(
    (a, b) => moduleNavOrderIndex(a.moduleId) - moduleNavOrderIndex(b.moduleId),
  );

  return {
    mainNavItems: resolved.filter((i) => i.section === "main"),
    lowerNavItems: resolved.filter((i) => i.section === "lower"),
    catalog: modules,
    unmappedModules: unmapped,
  };
}

/**
 * From `POST /organization-modules/pageable` rows (`moduleId` / `moduleName`),
 * reuses the same slug + nav resolution as {@link rbacModulesCatalogToSidebarNav}.
 */
export function organizationAssignmentsToSidebarNav(
  rows: OrganizationModuleDto[],
): {
  mainNavItems: ModuleNavItem[];
  lowerNavItems: ModuleNavItem[];
  assignments: OrganizationModuleDto[];
  unmappedAssignments: OrganizationModuleDto[];
} {
  const synthetic: RbacModuleDto[] = rows
    .filter((r) => r.moduleId != null && r.moduleId > 0)
    .map((r) => ({
      id: r.moduleId!,
      name: r.moduleName ?? "",
      associated: r.associated !== false,
    }));

  const r = rbacModulesCatalogToSidebarNav(synthetic);
  const unmappedIds = new Set(r.unmappedModules.map((m) => m.id));
  const unmappedAssignments = rows.filter(
    (row) => row.moduleId != null && unmappedIds.has(row.moduleId!),
  );

  return {
    mainNavItems: r.mainNavItems,
    lowerNavItems: r.lowerNavItems,
    assignments: rows,
    unmappedAssignments,
  };
}

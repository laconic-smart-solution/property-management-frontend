import type { LucideIcon } from "lucide-react";
import { FileSignature, Package, Users } from "lucide-react";
import { ModuleId, type ModuleId as ModuleSlug } from "./module-ids";
import {
  MODULE_NAV_ITEMS,
  type ModuleNavItem,
  isModuleAllowed,
} from "./module-registry";

export type SidebarNavLink = {
  kind: "link";
  item: ModuleNavItem;
};

export type SidebarNavGroup = {
  kind: "group";
  id: string;
  label: string;
  icon: LucideIcon;
  items: ModuleNavItem[];
};

export type SidebarNavEntry = SidebarNavLink | SidebarNavGroup;

type SidebarNavGroupDef = {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Child order inside the accordion */
  moduleIds: ModuleSlug[];
  /** Insert the group where this module appears in {@link MODULE_NAV_ITEMS} */
  anchorModuleId: ModuleSlug;
};

export const SIDEBAR_NAV_GROUPS: SidebarNavGroupDef[] = [
  {
    id: "users",
    label: "Users",
    icon: Users,
    moduleIds: [ModuleId.Tenants, ModuleId.Users],
    anchorModuleId: ModuleId.Tenants,
  },
  {
    id: "services",
    label: "Services",
    icon: Package,
    moduleIds: [ModuleId.ServiceOffer, ModuleId.Maintenance],
    anchorModuleId: ModuleId.ServiceOffer,
  },
  {
    id: "contracts",
    label: "Contracts",
    icon: FileSignature,
    moduleIds: [ModuleId.ContractAgreement, ModuleId.HoldingDepositAgreement, ModuleId.RentalService],
    anchorModuleId: ModuleId.ContractAgreement,
  },
];

const GROUPED_MODULE_IDS = new Set<ModuleSlug>(
  SIDEBAR_NAV_GROUPS.flatMap((g) => g.moduleIds),
);

function groupDefForModule(moduleId: ModuleSlug): SidebarNavGroupDef | undefined {
  return SIDEBAR_NAV_GROUPS.find((g) => g.moduleIds.includes(moduleId));
}

function resolveGroup(
  group: SidebarNavGroupDef,
  allowed: ReadonlySet<string>,
  itemByModuleId: Map<ModuleSlug, ModuleNavItem>,
): SidebarNavGroup | null {
  const items = group.moduleIds
    .map((id) => itemByModuleId.get(id))
    .filter(
      (item): item is ModuleNavItem =>
        item != null && isModuleAllowed(allowed, item.moduleId),
    );
  if (items.length === 0) return null;
  return {
    kind: "group",
    id: group.id,
    label: group.label,
    icon: group.icon,
    items,
  };
}

/**
 * Builds main/lower sidebar entries with accordion groups for Users, Services, and Contracts.
 */
export function buildSidebarNavEntries(allowed: ReadonlySet<string>): {
  main: SidebarNavEntry[];
  lower: SidebarNavEntry[];
} {
  const itemByModuleId = new Map<ModuleSlug, ModuleNavItem>(
    MODULE_NAV_ITEMS.map((item) => [item.moduleId, item]),
  );
  const insertedGroupIds = new Set<string>();
  const main: SidebarNavEntry[] = [];
  const lower: SidebarNavEntry[] = [];

  for (const item of MODULE_NAV_ITEMS) {
    const groupDef = groupDefForModule(item.moduleId);
    if (groupDef && !insertedGroupIds.has(groupDef.id)) {
      const group = resolveGroup(groupDef, allowed, itemByModuleId);
      if (group) {
        const anchor = itemByModuleId.get(groupDef.anchorModuleId);
        const target = anchor?.section === "lower" ? lower : main;
        target.push(group);
        insertedGroupIds.add(groupDef.id);
      }
    }

    if (!isModuleAllowed(allowed, item.moduleId)) continue;

    if (GROUPED_MODULE_IDS.has(item.moduleId)) continue;

    const link: SidebarNavLink = { kind: "link", item };
    if (item.section === "main") main.push(link);
    else lower.push(link);
  }

  return { main, lower };
}

import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  FileSignature,
  Home,
  Handshake,
  LayoutGrid,
  Package,
  Settings,
  ShieldCheck,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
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

export type SidebarDomainSection = {
  id: string;
  label: string;
  icon: LucideIcon;
  items: ModuleNavItem[];
};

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
    moduleIds: [
      ModuleId.ContractAgreement,
      ModuleId.HoldingDepositAgreement,
      ModuleId.RentalService,
    ],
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
 * Legacy helper retained for compatibility with barrel exports.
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

const COMMAND_CENTER_ITEM: ModuleNavItem = {
  moduleId: ModuleId.Core,
  to: "/home",
  label: "Command Center",
  icon: Home,
  section: "main",
};

const ORG_SETTINGS_ITEM: ModuleNavItem = {
  moduleId: ModuleId.Core,
  to: "/organization-settings",
  label: "Organization Settings",
  icon: Settings,
  section: "lower",
};

const REPORTS_ITEM: ModuleNavItem = {
  moduleId: ModuleId.Reports,
  to: "/reports",
  label: "Reports",
  icon: BarChart3,
  section: "lower",
};

type DomainSectionDef = {
  id: string;
  label: string;
  icon: LucideIcon;
  /** Either a ModuleSlug looked up in MODULE_NAV_ITEMS or an explicit Core item. */
  entries: Array<ModuleSlug | "command-center" | "org-settings" | "reports">;
};

/**
 * Operational Domains for the redesigned Admin Sidebar.
 * All backend ModuleId RBAC gates are preserved verbatim.
 */
const SIDEBAR_DOMAIN_DEFS: DomainSectionDef[] = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutGrid,
    entries: ["command-center", ModuleId.Workspace, ModuleId.Analytics],
  },
  {
    id: "properties",
    label: "Properties",
    icon: Building2,
    entries: [ModuleId.PropertyManagement],
  },
  {
    id: "leasing",
    label: "Leasing & Bookings",
    icon: Handshake,
    entries: [
      ModuleId.Bookings,
      ModuleId.ContractAgreement,
      ModuleId.HoldingDepositAgreement,
      ModuleId.RentalService,
    ],
  },
  {
    id: "tenants-services",
    label: "Tenants & Services",
    icon: UsersRound,
    entries: [
      ModuleId.Tenants,
      ModuleId.ServiceOffer,
      ModuleId.Maintenance,
      ModuleId.Communications,
    ],
  },
  {
    id: "finance-docs",
    label: "Finance & Docs",
    icon: Wallet,
    entries: [
      ModuleId.Billing,
      ModuleId.Documents,
      ModuleId.AdditionalForms,
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: BarChart3,
    entries: ["reports"],
  },
  {
    id: "administration",
    label: "Administration",
    icon: ShieldCheck,
    entries: [ModuleId.Organizations, ModuleId.Users, "org-settings"],
  },
];

export function buildSidebarDomainSections(
  allowed: ReadonlySet<string>,
  options: { isPlatformAdmin: boolean },
): SidebarDomainSection[] {
  const itemByModuleId = new Map<ModuleSlug, ModuleNavItem>(
    MODULE_NAV_ITEMS.map((item) => [item.moduleId, item]),
  );

  const sections: SidebarDomainSection[] = [];

  for (const def of SIDEBAR_DOMAIN_DEFS) {
    const items: ModuleNavItem[] = [];
    for (const entry of def.entries) {
      if (entry === "command-center") {
        items.push(COMMAND_CENTER_ITEM);
        continue;
      }
      if (entry === "org-settings") {
        items.push(ORG_SETTINGS_ITEM);
        continue;
      }
      if (entry === "reports") {
        if (isModuleAllowed(allowed, REPORTS_ITEM.moduleId)) items.push(REPORTS_ITEM);
        continue;
      }
      if (entry === ModuleId.Organizations && !options.isPlatformAdmin) {
        continue;
      }
      if (!isModuleAllowed(allowed, entry)) continue;
      const navItem = itemByModuleId.get(entry);
      if (navItem) items.push(navItem);
    }

    if (items.length > 0) {
      sections.push({
        id: def.id,
        label: def.label,
        icon: def.icon,
        items,
      });
    }
  }

  return sections;
}

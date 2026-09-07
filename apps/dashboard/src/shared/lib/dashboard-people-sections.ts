import { IdCard, type LucideIcon, Shield, UserRound, Users } from "lucide-react";
import { groupBySectionId } from "@dashboard/shared/lib/dashboard-section-grouping";
import type { DashboardPermission } from "@dashboard/shared/types/dashboard-api.types";

export type PeopleSectionId = "customer" | "tenant" | "staff" | "role" | "other";

export type PeopleSectionMeta = {
  id: PeopleSectionId;
  label: string;
  accentVar: `--chart-${1 | 2 | 3 | 4 | 5}`;
  icon: LucideIcon;
};

export const PEOPLE_SECTIONS: PeopleSectionMeta[] = [
  { id: "customer", label: "Customers", accentVar: "--chart-1", icon: UserRound },
  { id: "tenant", label: "Tenants", accentVar: "--chart-2", icon: Users },
  { id: "staff", label: "Staff", accentVar: "--chart-3", icon: IdCard },
  { id: "role", label: "Roles", accentVar: "--chart-4", icon: Shield },
  { id: "other", label: "Other", accentVar: "--chart-5", icon: Users },
];

const PEOPLE_PREFIX_TO_SECTION: Record<string, PeopleSectionId> = {
  customer: "customer",
  tenant: "tenant",
  staff: "staff",
  role: "role",
};

export function groupByPeopleSection<T extends { permission: DashboardPermission }>(
  entries: T[],
): Map<PeopleSectionId, T[]> {
  return groupBySectionId(entries, PEOPLE_PREFIX_TO_SECTION, "other");
}

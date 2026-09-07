import {
  Building2,
  Globe2,
  Layers,
  type LucideIcon,
  MapPinned,
  Waves,
} from "lucide-react";
import { groupBySectionId } from "@dashboard/shared/lib/dashboard-section-grouping";
import type { DashboardPermission } from "@dashboard/shared/types/dashboard-api.types";

export type InventorySectionId = "project" | "building" | "unit" | "facility" | "geography" | "other";

export type InventorySectionMeta = {
  id: InventorySectionId;
  label: string;
  /** Decorative grouping accent only — never used to encode data values. */
  accentVar: `--chart-${1 | 2 | 3 | 4 | 5}`;
  icon: LucideIcon;
};

/** Fixed display order; anything unrecognized falls into "other". */
export const INVENTORY_SECTIONS: InventorySectionMeta[] = [
  { id: "project", label: "Projects", accentVar: "--chart-1", icon: MapPinned },
  { id: "building", label: "Buildings", accentVar: "--chart-2", icon: Building2 },
  { id: "unit", label: "Units", accentVar: "--chart-3", icon: Layers },
  { id: "facility", label: "Facilities", accentVar: "--chart-4", icon: Waves },
  { id: "geography", label: "Geography", accentVar: "--chart-5", icon: Globe2 },
  { id: "other", label: "Other", accentVar: "--chart-1", icon: Layers },
];

const INVENTORY_PREFIX_TO_SECTION: Record<string, InventorySectionId> = {
  project: "project",
  building: "building",
  unit: "unit",
  facility: "facility",
  geography: "geography",
};

export function groupByInventorySection<T extends { permission: DashboardPermission }>(
  entries: T[],
): Map<InventorySectionId, T[]> {
  return groupBySectionId(entries, INVENTORY_PREFIX_TO_SECTION, "other");
}

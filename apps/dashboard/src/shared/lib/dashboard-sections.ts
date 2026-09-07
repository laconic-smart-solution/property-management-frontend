import {
  CalendarCheck,
  FileSignature,
  type LucideIcon,
  KeyRound,
  LayoutGrid,
  Package,
  Receipt,
} from "lucide-react";
import type { DashboardPermission } from "@dashboard/shared/types/dashboard-api.types";

export type DashboardSectionId =
  | "booking"
  | "rental"
  | "contract"
  | "service"
  | "invoice"
  | "other";

export type DashboardSectionMeta = {
  id: DashboardSectionId;
  label: string;
  /** Decorative grouping accent only — never used to encode data values. */
  accentVar: `--chart-${1 | 2 | 3 | 4 | 5}`;
  /** Identifies the domain at a glance instead of a colored border/strip. */
  icon: LucideIcon;
};

/** Fixed display order for the first-target flow; anything else falls into "other". */
export const DASHBOARD_SECTIONS: DashboardSectionMeta[] = [
  { id: "booking", label: "Booking", accentVar: "--chart-1", icon: CalendarCheck },
  { id: "rental", label: "Rental", accentVar: "--chart-2", icon: KeyRound },
  { id: "contract", label: "Contract & Agreement", accentVar: "--chart-3", icon: FileSignature },
  { id: "service", label: "Service Offers", accentVar: "--chart-4", icon: Package },
  { id: "invoice", label: "Invoice & Billing", accentVar: "--chart-5", icon: Receipt },
  { id: "other", label: "Other", accentVar: "--chart-1", icon: LayoutGrid },
];

const DOMAIN_PREFIX_TO_SECTION: Record<string, DashboardSectionId> = {
  booking: "booking",
  rental: "rental",
  contract: "contract",
  service: "service",
  invoice: "invoice",
};

/** `dashboard.booking_pending_approval` -> "booking" section. Unknown prefixes -> "other". */
export function sectionIdForPermissionCode(code: string): DashboardSectionId {
  const withoutNamespace = code.startsWith("dashboard.")
    ? code.slice("dashboard.".length)
    : code;
  const domain = withoutNamespace.split("_")[0] ?? "";
  return DOMAIN_PREFIX_TO_SECTION[domain] ?? "other";
}

export function groupByDashboardSection<T extends { permission: DashboardPermission }>(
  entries: T[],
): Map<DashboardSectionId, T[]> {
  const grouped = new Map<DashboardSectionId, T[]>();
  for (const entry of entries) {
    const sectionId = sectionIdForPermissionCode(entry.permission.code);
    const bucket = grouped.get(sectionId);
    if (bucket) bucket.push(entry);
    else grouped.set(sectionId, [entry]);
  }
  return grouped;
}

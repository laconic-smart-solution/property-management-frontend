import type { ComponentType } from "react";
import {
  Bell,
  Building2,
  CalendarDays,
  LayoutDashboard,
  MessageSquare,
  Receipt,
  Search,
  User,
  Wrench,
} from "lucide-react";
import { appHref } from "@customer-app/shared/lib/app-href";

export type NavIcon = ComponentType<{ className?: string }>;

export type MemberNavKey = "home" | "explore" | "bookings" | "spaces" | "billing";

export type MemberNavItem = {
  key: MemberNavKey;
  label: string;
  icon: NavIcon;
  /** Destination (already prefixed via appHref). */
  to: string;
  /** Path prefixes that mark this item as active. */
  match: string[];
};

/** The five top-level destinations of the signed-in experience (desktop nav + mobile tabs). */
export const MEMBER_NAV: MemberNavItem[] = [
  { key: "home", label: "Home", icon: LayoutDashboard, to: appHref("dashboard"), match: ["/dashboard"] },
  { key: "explore", label: "Explore", icon: Search, to: appHref("explore/units"), match: ["/explore"] },
  { key: "bookings", label: "Bookings", icon: CalendarDays, to: appHref("bookings"), match: ["/bookings"] },
  {
    key: "spaces",
    label: "My Spaces",
    icon: Building2,
    to: appHref("leases"),
    match: ["/leases", "/holding-deposits", "/maintenance"],
  },
  { key: "billing", label: "Billing", icon: Receipt, to: appHref("invoices"), match: ["/invoices"] },
];

export type MoreNavItem = {
  label: string;
  icon: NavIcon;
  to: string;
  badgeKey?: "messages" | "notifications";
};

/** Secondary destinations — shown in the mobile "More" sheet. */
export const MORE_NAV: MoreNavItem[] = [
  { label: "My Spaces", icon: Building2, to: appHref("leases") },
  { label: "Maintenance", icon: Wrench, to: appHref("leases") + "?tab=maintenance" },
  { label: "Messages", icon: MessageSquare, to: appHref("messages"), badgeKey: "messages" },
  { label: "Notifications", icon: Bell, to: appHref("notifications"), badgeKey: "notifications" },
  { label: "Profile & documents", icon: User, to: appHref("profile") },
];

export function pathMatchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isMemberNavActive(pathname: string, item: MemberNavItem): boolean {
  return item.match.some((prefix) => pathMatchesPrefix(pathname, prefix));
}

/** Routes where the mobile bottom bar would cover a composer / sticky checkout. */
export function hidesMobileBottomNav(pathname: string): boolean {
  const path = pathname.split("?")[0] ?? "";
  return path.startsWith("/messages/") || path === "/bookings/new";
}

import type { LucideIcon } from "lucide-react";
import { Briefcase, Home, Users } from "lucide-react";
import type {
  AnnouncementAudience,
  AnnouncementPriority,
  AnnouncementStatus,
} from "@communication-notification/shared/types/comm-api.types";

export const PRIORITY_STYLES: Record<
  AnnouncementPriority,
  { bg: string; text: string; dot: string; label: string }
> = {
  NORMAL: { bg: "bg-stone-100", text: "text-stone-600", dot: "bg-stone-400", label: "Normal" },
  IMPORTANT: { bg: "bg-orange-50", text: "text-orange-700", dot: "bg-orange-500", label: "Important" },
  URGENT: { bg: "bg-red-50", text: "text-red-700", dot: "bg-red-500", label: "Urgent" },
};

export const STATUS_STYLES: Record<
  AnnouncementStatus,
  { bg: string; text: string; dot: string; label: string }
> = {
  DRAFT: { bg: "bg-stone-100", text: "text-stone-600", dot: "bg-stone-400", label: "Draft" },
  PUBLISHED: { bg: "bg-teal-50", text: "text-teal-700", dot: "bg-teal-500", label: "Published" },
  EXPIRED: { bg: "bg-stone-100", text: "text-stone-500", dot: "bg-stone-300", label: "Expired" },
};

export const AUDIENCE_STYLES: Record<
  AnnouncementAudience,
  { bg: string; text: string; icon: LucideIcon; label: string }
> = {
  ALL_TENANTS: { bg: "bg-indigo-50", text: "text-indigo-700", icon: Users, label: "All tenants" },
  OWNERS: { bg: "bg-[#FDF6EB]", text: "text-[#8B6520]", icon: Home, label: "Owners" },
  STAFF: { bg: "bg-violet-50", text: "text-violet-700", icon: Briefcase, label: "Staff" },
};

export const ANNOUNCEMENT_PROJECTS = [
  { id: 101, name: "Laconic Towers" },
  { id: 102, name: "Riverside Residences" },
  { id: 103, name: "Sunset Plaza" },
  { id: 104, name: "Central Park Homes" },
] as const;

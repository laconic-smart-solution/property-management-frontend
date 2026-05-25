import type { LucideIcon } from "lucide-react";
import type {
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

export const ANNOUNCEMENT_PROJECTS = [
  { id: 101, name: "Laconic Towers" },
  { id: 102, name: "Riverside Residences" },
  { id: 103, name: "Sunset Plaza" },
  { id: 104, name: "Central Park Homes" },
] as const;

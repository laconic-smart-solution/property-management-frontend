import type { UnitType } from "@property-management/features/floor-plan/floor-plan.types";

export const PIXELS_PER_METER = 30;

export const UNIT_TYPE_COLORS: Record<
  UnitType,
  { fill: string; stroke: string; text: string }
> = {
  HOT_DESK: { fill: "#FDF6EB", stroke: "#E7AE59", text: "#8B6520" },
  DEDICATED_DESK: { fill: "#EEF2FF", stroke: "#6366F1", text: "#3730A3" },
  MEETING_ROOM: { fill: "#F5F3FF", stroke: "#8B5CF6", text: "#5B21B6" },
  PRIVATE_OFFICE: { fill: "#F0FDFA", stroke: "#0D9488", text: "#115E59" },
  EVENT_SPACE: { fill: "#FDF2F8", stroke: "#EC4899", text: "#9D174D" },
  PHONE_BOOTH: { fill: "#F5F5F4", stroke: "#A8A29E", text: "#44403C" },
};

export const STATUS_COLORS = {
  available: {
    dot: "#0D9488",
    bg: "#F0FDFA",
    text: "#115E59",
    label: "Available",
  },
  limited: {
    dot: "#F97316",
    bg: "#FFF7ED",
    text: "#9A3412",
    label: "Limited slots",
  },
  booked: {
    dot: "#DC2626",
    bg: "#FEF2F2",
    text: "#991B1B",
    label: "Booked",
  },
  maintenance: {
    dot: "#78716C",
    bg: "#F5F5F4",
    text: "#44403C",
    label: "Unavailable",
  },
} as const;

export const TYPE_FILTER_ORDER: Array<UnitType | "ALL"> = [
  "ALL",
  "HOT_DESK",
  "DEDICATED_DESK",
  "MEETING_ROOM",
  "PRIVATE_OFFICE",
  "EVENT_SPACE",
  "PHONE_BOOTH",
];

export function typeLabel(t: UnitType | "ALL"): string {
  if (t === "ALL") return "All spaces";
  const map: Record<UnitType, string> = {
    HOT_DESK: "Hot desk",
    DEDICATED_DESK: "Dedicated desk",
    MEETING_ROOM: "Meeting room",
    PRIVATE_OFFICE: "Private office",
    EVENT_SPACE: "Event space",
    PHONE_BOOTH: "Phone booth",
  };
  return map[t];
}

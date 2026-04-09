import type { LegacyUnitType } from "./floor-plan.types";
import type { UnitCategoryDto } from "@property-management/shared/types/prty-api.types";

export const PIXELS_PER_METER = 28;

export const UNIT_TYPE_COLORS: Record<
  LegacyUnitType,
  { fill: string; stroke: string; text: string }
> = {
  HOT_DESK: { fill: "#FDF6EB", stroke: "#E7AE59", text: "#8B6520" },
  DEDICATED_DESK: { fill: "#EEF2FF", stroke: "#6366F1", text: "#3730A3" },
  MEETING_ROOM: { fill: "#F5F3FF", stroke: "#8B5CF6", text: "#5B21B6" },
  PRIVATE_OFFICE: { fill: "#F0FDFA", stroke: "#0D9488", text: "#115E59" },
  EVENT_SPACE: { fill: "#FDF2F8", stroke: "#EC4899", text: "#9D174D" },
  PHONE_BOOTH: { fill: "#F5F5F4", stroke: "#A8A29E", text: "#44403C" },
};

export const DEFAULT_BLOCK_COLOR = {
  fill: "#F5F5F4",
  stroke: "#D6D3D1",
  text: "#78716C",
};

/** Maps legacy enum to API category (historic payloads). */
export const TYPE_CATEGORY_HINT: Partial<
  Record<LegacyUnitType, UnitCategoryDto>
> =
  {
    HOT_DESK: "WORK",
    DEDICATED_DESK: "WORK",
    MEETING_ROOM: "MEETING",
    PRIVATE_OFFICE: "WORK",
    EVENT_SPACE: "EVENT",
    PHONE_BOOTH: "SUPPORT",
  };

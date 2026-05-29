import type { AvailabilityState } from "@analytics-reporting/shared/types/prty-availability-api.types";

/** SVG fill/stroke for each front-desk availability state (matches page legend). */
export const AVAILABILITY_PLAN_STYLES: Record<
  AvailabilityState,
  { fill: string; stroke: string; dot: string; text: string; label: string }
> = {
  AVAILABLE: {
    fill: "#ecfdf5",
    stroke: "#10b981",
    dot: "#10b981",
    text: "#047857",
    label: "Available",
  },
  BOOKED: {
    fill: "#fffbeb",
    stroke: "#f59e0b",
    dot: "#f59e0b",
    text: "#b45309",
    label: "Booked today",
  },
  OCCUPIED: {
    fill: "#eef2ff",
    stroke: "#6366f1",
    dot: "#6366f1",
    text: "#4338ca",
    label: "Occupied",
  },
  MAINTENANCE: {
    fill: "#fff1f2",
    stroke: "#f43f5e",
    dot: "#f43f5e",
    text: "#be123c",
    label: "Maintenance",
  },
  ON_HOLD: {
    fill: "#f5f5f4",
    stroke: "#78716c",
    dot: "#78716c",
    text: "#44403c",
    label: "On hold",
  },
  DISABLED: {
    fill: "#e7e5e4",
    stroke: "#57534e",
    dot: "#57534e",
    text: "#292524",
    label: "Disabled",
  },
};

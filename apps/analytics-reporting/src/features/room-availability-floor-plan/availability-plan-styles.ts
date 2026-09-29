import type { AvailabilityState } from "@analytics-reporting/shared/types/prty-availability-api.types";

/** Soft map palette: cool gray-blue available, coral / peach / amber for busy states. */
export const AVAILABILITY_PLAN_STYLES: Record<
  AvailabilityState,
  { fill: string; stroke: string; dot: string; text: string; label: string }
> = {
  AVAILABLE: {
    fill: "#d8dee8",
    stroke: "#b7c0d0",
    dot: "#8b95a8",
    text: "#5c6578",
    label: "Available",
  },
  BOOKED: {
    fill: "#f6c07a",
    stroke: "#e39a3c",
    dot: "#e39a3c",
    text: "#9a5b12",
    label: "Booked today",
  },
  OCCUPIED: {
    fill: "#c7d7f8",
    stroke: "#4f46e5",
    dot: "#4f46e5",
    text: "#312e81",
    label: "Occupied",
  },
  MAINTENANCE: {
    fill: "#f3b6b0",
    stroke: "#e38d86",
    dot: "#e38d86",
    text: "#a24d47",
    label: "Maintenance",
  },
  ON_HOLD: {
    fill: "#f0d0c8",
    stroke: "#d9a89e",
    dot: "#d9a89e",
    text: "#8a5e56",
    label: "On hold",
  },
  DISABLED: {
    fill: "#eceff4",
    stroke: "#cfd5de",
    dot: "#9aa3b2",
    text: "#6b7382",
    label: "Disabled",
  },
};

export const CHART_COLORS = {
  gold: "#E7AE59",
  goldLight: "#FAE8C8",
  goldDark: "#B07D2E",
  teal: "#0D9488",
  orange: "#F97316",
  red: "#DC2626",
  indigo: "#6366F1",
  violet: "#8B5CF6",
  pink: "#EC4899",
  stone400: "#A8A29E",
  stone500: "#857f79",
  stone700: "#44403C",
  series: ["#E7AE59", "#0D9488", "#6366F1", "#8B5CF6", "#EC4899", "#F97316"],
} as const;

export const ANALYTICS_TABS = [
  { to: "/analytics", label: "Overview", end: true },
  { to: "/analytics/revenue", label: "Revenue", end: false },
  { to: "/analytics/bookings", label: "Bookings", end: false },
  { to: "/analytics/billing", label: "Billing & Payment", end: false },
  { to: "/analytics/room-availability", label: "Room Availability", end: false },
  { to: "/analytics/reports", label: "Reports", end: false },
] as const;

export const DATE_PRESETS = [
  "Today",
  "7 days",
  "30 days",
  "3 months",
  "12 months",
] as const;

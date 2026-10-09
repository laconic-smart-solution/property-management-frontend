/**
 * Maps a breakdown slice label (e.g. "Paid", "Overdue", "Pending approval") to the
 * app's fixed status scale (good/warning/serious/critical — see packages/ui globals.css).
 * Status colors are reserved and never reused for plain series identity, so this is
 * a keyword heuristic rather than an exact enum match: backend controls the exact
 * bucket labels/granularity, the frontend just needs to color whatever it sends.
 */
export type WorkspaceStatusRole = "good" | "warning" | "serious" | "critical" | "neutral";

const GOOD_KEYWORDS = ["paid", "confirmed", "approved", "active", "resolved", "completed", "checked_in", "checked in", "occupied", "occupying", "mapped", "linked", "assigned"];
const WARNING_KEYWORDS = ["pending", "due soon", "due_soon", "awaiting", "draft", "in progress", "in_progress", "missing", "vacant", "invited", "prospect", "unassigned", "no role", "moved out"];
const SERIOUS_KEYWORDS = ["no show", "no_show", "expiring", "review", "maintenance"];
const CRITICAL_KEYWORDS = ["overdue", "cancelled", "canceled", "rejected", "inactive", "failed", "terminated", "void", "disabled"];

function matchesAny(label: string, keywords: string[]): boolean {
  return keywords.some((keyword) => label.includes(keyword));
}

export function statusRoleForLabel(label: string): WorkspaceStatusRole {
  const normalized = label.trim().toLowerCase();
  if (matchesAny(normalized, CRITICAL_KEYWORDS)) return "critical";
  if (matchesAny(normalized, SERIOUS_KEYWORDS)) return "serious";
  if (matchesAny(normalized, WARNING_KEYWORDS)) return "warning";
  if (matchesAny(normalized, GOOD_KEYWORDS)) return "good";
  return "neutral";
}

const STATUS_ROLE_VAR_NAME: Record<WorkspaceStatusRole, string> = {
  good: "--status-good",
  warning: "--status-warning",
  serious: "--status-serious",
  critical: "--status-critical",
  neutral: "--muted-foreground",
};

const STATUS_ROLE_HEX_FALLBACK: Record<WorkspaceStatusRole, string> = {
  good: "#0ca30c",
  warning: "#fab219",
  serious: "#ec835a",
  critical: "#d03b3b",
  neutral: "#78716c",
};

/** For DOM elements (legend swatches) — stays reactive to theme changes via CSS. */
export function statusRoleCssVar(role: WorkspaceStatusRole): string {
  return `var(${STATUS_ROLE_VAR_NAME[role]})`;
}

/**
 * For canvas (chart.js): CSS custom properties don't resolve inside a canvas
 * fillStyle, so read the computed value off the root element instead.
 */
export function statusRoleResolvedColor(role: WorkspaceStatusRole): string {
  if (typeof window === "undefined") return STATUS_ROLE_HEX_FALLBACK[role];
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(STATUS_ROLE_VAR_NAME[role])
    .trim();
  return value || STATUS_ROLE_HEX_FALLBACK[role];
}

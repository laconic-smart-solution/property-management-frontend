/** Route prefixes rendered under `AppLayout` (signed-in workspace), after `/:organizationCode`. */
const APP_SHELL_SEGMENTS = [
  "dashboard",
  "bookings",
  "leases",
  "invoices",
  "holding-deposits",
  "messages",
  "notifications",
  "profile",
] as const;

/**
 * True when `pathname` is an app-shell route for the org-scoped customer app
 * (e.g. `/acme/dashboard`, `/acme/leases/…`).
 */
export function isCustomerAppShellPath(pathname: string): boolean {
  const p = pathname.split("?")[0] ?? "";
  const parts = p.split("/").filter(Boolean);
  if (parts.length < 2) return false;
  const afterOrg = parts[1];
  if (afterOrg == null) return false;
  return APP_SHELL_SEGMENTS.some(
    (seg) => afterOrg === seg || afterOrg.startsWith(`${seg}/`),
  );
}

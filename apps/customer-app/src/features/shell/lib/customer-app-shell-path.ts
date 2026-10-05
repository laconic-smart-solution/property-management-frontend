/** Route prefixes rendered under `AppLayout` (signed-in workspace). */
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
 * True when `pathname` is an app-shell route
 * (e.g. `/dashboard`, `/leases/…`).
 */
export function isCustomerAppShellPath(pathname: string): boolean {
  const p = pathname.split("?")[0] ?? "";
  const parts = p.split("/").filter(Boolean);
  if (parts.length < 1) return false;
  const first = parts[0];
  if (first == null) return false;
  return APP_SHELL_SEGMENTS.some(
    (seg) => first === seg || first.startsWith(`${seg}/`),
  );
}

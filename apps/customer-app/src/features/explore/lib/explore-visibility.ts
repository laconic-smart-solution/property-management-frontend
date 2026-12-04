/**
 * Directory rows (projects / buildings / floors) in these states are internal operations
 * concerns — customers should never see them listed, so there is no "Closed" / "Maintenance" tab.
 */
const HIDDEN_DIRECTORY_STATUSES = new Set(["CLOSED", "MAINTENANCE"]);

export function isCustomerVisibleStatus(status: string | null | undefined): boolean {
  if (!status) return true;
  return !HIDDEN_DIRECTORY_STATUSES.has(status.trim().toUpperCase());
}

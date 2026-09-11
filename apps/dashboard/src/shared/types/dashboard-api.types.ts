/** Lily `ApiResponse<T>` envelope (matches the shape other Lily-backed modules use). */
export type DashboardApiResponse<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
};

/**
 * A card/chart is gated behind this permission code. The backend only includes
 * an entry in the response array if the caller holds it — the frontend never
 * filters by permission itself, it just renders whatever comes back.
 */
export type DashboardPermission = {
  code: string;
  name: string;
};

/** `GET /api/v1/dashboard/cards` — one entry per stat tile. */
export type DashboardCard = {
  permission: DashboardPermission;
  count: number;
  /** Default `count`. Currency values are integers in THB (no decimals). */
  format?: "count" | "currency";
  /**
   * `period` honors `from`/`to` + customer. `live` is a now-snapshot:
   * customer only — ignore the date range.
   */
  scope?: "period" | "live";
};

export type DashboardChartPoint = {
  label: string;
  value: number;
};

/**
 * `GET /api/v1/dashboard/charts` — one entry per widget.
 * `series` (ordered, e.g. by date) renders as a line/bar trend;
 * `breakdown` (unordered, e.g. by status) renders as a donut with status colors.
 * Exactly one of the two should be present per entry.
 */
export type DashboardChart = {
  permission: DashboardPermission;
  series?: DashboardChartPoint[];
  breakdown?: DashboardChartPoint[];
};

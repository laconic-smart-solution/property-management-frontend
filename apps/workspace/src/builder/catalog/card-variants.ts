// Size tiers a placed widget can be resized between, in grid units
// (12-column grid — see WorkspaceCanvas). Each variant is a distinct,
// fixed width x height "shape" — not just a width tier reusing one global
// height — so a "full" chart is a genuinely bigger panel, not just a wide
// strip stretched to the same short box as a "small" stat tile. Picked
// after the item is already on the canvas via the hover-revealed size
// picker in WidgetChrome, not at drop time — dropping always uses the
// widget type's `defaultVariant`.
export type CardVariantKey = "small" | "medium" | "large" | "full" | "hero" | "bar" | "action";

export type CardVariant = {
  label: string;
  w: number;
  h: number;
};

export type WidgetType =
  | "StatCard"
  | "Gauge"
  | "RenewalRateGauge"
  | "OccupancyRateGauge"
  | "BarChartMini"
  | "LineChartMini"
  | "BookingVolumeChart"
  | "RevenueTrendChart"
  | "RequestTrendChart"
  | "OccupancyTrendChart"
  | "SignupTrendChart"
  | "DonutChart"
  | "InvoiceStatusDonut"
  | "UnitStatusDonut"
  | "OfferStatusDonut"
  | "RoleSplitDonut"
  | "PolarAreaChart"
  | "RadarChart"
  | "RankedBarList"
  | "DataTable"
  | "BookingTable"
  | "InvoiceTable"
  | "ContractTable"
  | "RentalContractTable"
  | "ServiceOfferTable"
  | "MaintenanceRequestTable"
  | "PeopleTable"
  | "ListWidget"
  | "CalendarWidget"
  | "ContractCalendarWidget"
  | "BillingCalendarWidget"
  | "HeatmapWidget"
  | "PropertyHierarchyTable"
  | "AlertFeed"
  | "QuickActionsBar"
  | "QuickActionButton"
  | "CustomerSnapshotGroup"
  | "RoomAvailabilityDisplay";

export const CARD_VARIANTS: Record<CardVariantKey, CardVariant> = {
  small: { label: "S", w: 2, h: 2 }, // 130px tall — compact stat tile
  medium: { label: "M", w: 4, h: 4 }, // 270px — a normal single chart
  large: { label: "L", w: 6, h: 5 }, // 340px — a bigger, detailed chart
  full: { label: "Full", w: 12, h: 6 }, // 410px — full-width feature panel
  hero: { label: "XL", w: 12, h: 10 }, // 670px — tall full-width floor plan
  bar: { label: "Bar", w: 12, h: 2 }, // 130px — full-width, single row (e.g. quick actions)
  action: { label: "Action", w: 3, h: 1 }, // 60px — a single quick-action button; 4 fit per row
};

export const CARD_VARIANT_ORDER: CardVariantKey[] = ["small", "medium", "large", "full", "hero", "bar", "action"];

type VariantConfig = {
  variants: CardVariantKey[];
  defaultVariant: CardVariantKey;
};

// Pure count/status widgets only ever make sense at one size; charts and
// other visualizations get a real range to resize between.
const VARIANTS_BY_WIDGET: Record<WidgetType, VariantConfig> = {
  StatCard: { variants: ["small"], defaultVariant: "small" },
  Gauge: { variants: ["small"], defaultVariant: "small" },
  // Ring + renewed/due count + per-type breakdown bars need real room — no
  // "small" tile, unlike the plain Gauge.
  RenewalRateGauge: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  OccupancyRateGauge: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  BarChartMini: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  LineChartMini: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  // Header (total + trend) plus a per-day strip below the chart need real
  // room to read — no "small" tile, unlike the plain mini charts.
  BookingVolumeChart: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  RequestTrendChart: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  // Same reasoning: header (total + trend) needs real room.
  RevenueTrendChart: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  OccupancyTrendChart: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  SignupTrendChart: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  DonutChart: { variants: ["small", "medium", "large"], defaultVariant: "small" },
  // Center total + count/amount legend rows need more room than a plain
  // donut — no "small" tile.
  InvoiceStatusDonut: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  UnitStatusDonut: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  OfferStatusDonut: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  RoleSplitDonut: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  // Radial charts need real width/height to read well — no "small" tile.
  PolarAreaChart: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  RadarChart: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  RankedBarList: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  DataTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  // Tabs + status filter need the same room a plain table does.
  BookingTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  InvoiceTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  ContractTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  RentalContractTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  ServiceOfferTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  MaintenanceRequestTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  PeopleTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  ListWidget: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  // Includes a detail panel for the selected date alongside the grid —
  // needs real room, so no small/medium: those are grid-only.
  CalendarWidget: { variants: ["large", "full"], defaultVariant: "large" },
  ContractCalendarWidget: { variants: ["large", "full"], defaultVariant: "large" },
  BillingCalendarWidget: { variants: ["large", "full"], defaultVariant: "large" },
  HeatmapWidget: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  // Spreadsheet-style rowSpan table needs real width to read — no "small" tile.
  PropertyHierarchyTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  AlertFeed: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  // Single row of action buttons — full-width, short "bar" shape only.
  // (Superseded by individual QuickActionButton tiles below — kept registered
  // since nothing prevents it from being resurrected later.)
  QuickActionsBar: { variants: ["bar"], defaultVariant: "bar" },
  // One button per module, placed and resized independently — no other size
  // makes sense for a single labeled action.
  QuickActionButton: { variants: ["action"], defaultVariant: "action" },
  // A grid of metric tiles plus the customer filter needs real room — no
  // "small" tile.
  CustomerSnapshotGroup: { variants: ["large", "full"], defaultVariant: "large" },
  // Front-desk floor plan — full-width only; XL is the default so rooms stay readable.
  RoomAvailabilityDisplay: { variants: ["full", "hero"], defaultVariant: "hero" },
};

const FALLBACK_VARIANTS: VariantConfig = { variants: ["medium"], defaultVariant: "medium" };

/** Which size variants a given widget *component* (not catalog item) supports. */
export function variantsForWidget(widgetType: WidgetType | undefined): VariantConfig {
  if (!widgetType) return FALLBACK_VARIANTS;
  return VARIANTS_BY_WIDGET[widgetType] ?? FALLBACK_VARIANTS;
}

/** {w, h} for a catalog item's widget type at its default variant. */
export function defaultSizeForItem(catalogItem: { widget?: WidgetType } | undefined): CardVariant {
  const { defaultVariant } = variantsForWidget(catalogItem?.widget);
  return CARD_VARIANTS[defaultVariant];
}

// Widgets that already draw their own bordered sub-sections (e.g. a grid of
// bordered metric tiles) skip WidgetChrome's own outer border/background —
// otherwise it's a border around a grid of borders, doubled up for no reason.
const BARE_CHROME_WIDGETS = new Set<WidgetType>(["CustomerSnapshotGroup", "QuickActionButton"]);

/** Whether a widget type should render without WidgetChrome's own border/background. */
export function hasBareChrome(widgetType: WidgetType | undefined): boolean {
  return !!widgetType && BARE_CHROME_WIDGETS.has(widgetType);
}

// Size tiers a placed widget can be resized between, in grid units
// (12-column grid — see DashboardCanvas). Each variant is a distinct,
// fixed width x height "shape" — not just a width tier reusing one global
// height — so a "full" chart is a genuinely bigger panel, not just a wide
// strip stretched to the same short box as a "small" stat tile. Picked
// after the item is already on the canvas via the hover-revealed size
// picker in WidgetChrome, not at drop time — dropping always uses the
// widget type's `defaultVariant`.
export const CARD_VARIANTS = {
  small: { label: "S", w: 2, h: 3 }, // 200px tall — compact stat tile
  medium: { label: "M", w: 4, h: 4 }, // 270px — a normal single chart
  large: { label: "L", w: 6, h: 5 }, // 340px — a bigger, detailed chart
  full: { label: "Full", w: 12, h: 6 }, // 410px — full-width feature panel
};

export const CARD_VARIANT_ORDER = ["small", "medium", "large", "full"];

// Pure count/status widgets only ever make sense at one size; charts and
// other visualizations get a real range to resize between.
const VARIANTS_BY_WIDGET = {
  StatCard: { variants: ["small"], defaultVariant: "small" },
  Gauge: { variants: ["small"], defaultVariant: "small" },
  BarChartMini: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  DonutChart: { variants: ["small", "medium", "large"], defaultVariant: "small" },
  RankedBarList: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  DataTable: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  ListWidget: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  CalendarWidget: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  HeatmapWidget: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
  PropertyTree: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  AlertFeed: { variants: ["small", "medium", "large", "full"], defaultVariant: "medium" },
  QuickActionsBar: { variants: ["medium", "large", "full"], defaultVariant: "medium" },
};

const FALLBACK_VARIANTS = { variants: ["medium"], defaultVariant: "medium" };

/** Which size variants a given widget *component* (not catalog item) supports. */
export function variantsForWidget(widgetType) {
  return VARIANTS_BY_WIDGET[widgetType] ?? FALLBACK_VARIANTS;
}

/** {w, h} for a catalog item's widget type at its default variant. */
export function defaultSizeForItem(catalogItem) {
  const { defaultVariant } = variantsForWidget(catalogItem?.widget);
  return CARD_VARIANTS[defaultVariant];
}

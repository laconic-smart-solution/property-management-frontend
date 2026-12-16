import type { CustomerExploreListingMode } from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";

export type ExploreSpacePriceSort = "relevance" | "price-asc" | "price-desc";

export type ExploreSpacePriceFilter = {
  min?: number;
  max?: number;
  sort: ExploreSpacePriceSort;
};

/** Comparable list price in THB for the active listing mode; null when not configured on the unit. */
export function exploreSpaceListPrice(
  space: ExploreSpace,
  mode: CustomerExploreListingMode,
): number | null {
  if (mode === "rent") {
    return space.listedRentMonthlyThb ?? null;
  }
  if (mode === "any") {
    if (space.bookable && space.listedBookHourlyThb != null) {
      return space.listedBookHourlyThb;
    }
    return space.listedRentMonthlyThb ?? space.listedBookHourlyThb ?? null;
  }
  return space.listedBookHourlyThb ?? null;
}

export function exploreSpacePriceUnitLabel(
  mode: CustomerExploreListingMode,
): string {
  if (mode === "rent") return "/ month";
  if (mode === "book") return "/ hr";
  return "";
}

export function exploreSpacePriceSortLabel(
  sort: ExploreSpacePriceSort,
): string {
  switch (sort) {
    case "price-asc":
      return "Price (low to high)";
    case "price-desc":
      return "Price (high to low)";
    default:
      return "Recommended";
  }
}

/** Compact label for the sort trigger pill (full labels stay in the menu). */
export function exploreSpacePriceSortTriggerLabel(
  sort: ExploreSpacePriceSort,
): string {
  switch (sort) {
    case "price-asc":
      return "Low → high";
    case "price-desc":
      return "High → low";
    default:
      return "Sort";
  }
}

export function isExploreSpacePriceFilterActive(
  filter: ExploreSpacePriceFilter,
): boolean {
  return (
    filter.sort !== "relevance" ||
    filter.min != null ||
    filter.max != null
  );
}

export function applyExploreSpacePriceFilters(
  spaces: ExploreSpace[],
  mode: CustomerExploreListingMode,
  filter: ExploreSpacePriceFilter,
): ExploreSpace[] {
  const { min, max, sort } = filter;
  const hasRange = min != null || max != null;
  const needsListedPrice = hasRange || sort !== "relevance";

  let result = spaces;

  if (needsListedPrice) {
    result = result.filter((s) => exploreSpaceListPrice(s, mode) != null);
  }

  if (min != null) {
    result = result.filter((s) => {
      const p = exploreSpaceListPrice(s, mode);
      return p != null && p >= min;
    });
  }

  if (max != null) {
    result = result.filter((s) => {
      const p = exploreSpaceListPrice(s, mode);
      return p != null && p <= max;
    });
  }

  if (sort === "relevance") return result;

  return [...result].sort((a, b) => {
    const pa = exploreSpaceListPrice(a, mode);
    const pb = exploreSpaceListPrice(b, mode);
    if (pa == null && pb == null) {
      return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    }
    if (pa == null) return 1;
    if (pb == null) return -1;
    const diff = sort === "price-asc" ? pa - pb : pb - pa;
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });
}

export function formatExplorePriceThb(amount: number): string {
  return amount.toLocaleString("en-US", {
    maximumFractionDigits: amount < 1000 ? 0 : 0,
  });
}

export type ExploreSpacePricePreset = {
  id: string;
  label: string;
  min?: number;
  max?: number;
};

export function exploreSpacePricePresets(
  mode: CustomerExploreListingMode,
): ExploreSpacePricePreset[] {
  if (mode === "any") {
    return [{ id: "any", label: "Any price" }];
  }
  if (mode === "rent") {
    return [
      { id: "any", label: "Any price" },
      { id: "under-20k", label: "Under ฿20k", max: 19_999 },
      { id: "20k-50k", label: "฿20k – 50k", min: 20_000, max: 50_000 },
      { id: "50k-100k", label: "฿50k – 100k", min: 50_000, max: 100_000 },
      { id: "100k-plus", label: "฿100k+", min: 100_000 },
    ];
  }
  return [
    { id: "any", label: "Any price" },
    { id: "under-200", label: "Under ฿200/hr", max: 199 },
    { id: "200-500", label: "฿200 – 500/hr", min: 200, max: 500 },
    { id: "500-1000", label: "฿500 – 1k/hr", min: 500, max: 1000 },
    { id: "1000-plus", label: "฿1k+/hr", min: 1000 },
  ];
}

export function priceFilterSummary(
  filter: ExploreSpacePriceFilter,
  mode: CustomerExploreListingMode,
): string | null {
  const unit = mode === "rent" ? "/mo" : mode === "book" ? "/hr" : "";
  const parts: string[] = [];
  if (filter.min != null && filter.max != null) {
    parts.push(
      `฿${formatExplorePriceThb(filter.min)}–${formatExplorePriceThb(filter.max)}${unit}`,
    );
  } else if (filter.min != null) {
    parts.push(`from ฿${formatExplorePriceThb(filter.min)}${unit}`);
  } else if (filter.max != null) {
    parts.push(`up to ฿${formatExplorePriceThb(filter.max)}${unit}`);
  }
  if (filter.sort !== "relevance") {
    parts.push(exploreSpacePriceSortLabel(filter.sort).toLowerCase());
  }
  return parts.length > 0 ? parts.join(" · ") : null;
}

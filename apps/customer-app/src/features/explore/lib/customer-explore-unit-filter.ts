import type { PrtyUnitFilter } from "@property-management/shared/types/prty-api.types";

export type CustomerExploreUnitsScope = {
  projectId?: number;
  buildingId?: number;
  floorId?: number;
};

/** Primary explore split: hourly booking, lease-style rent, or both (see unit `bookable` / `rentable`). */
export type CustomerExploreListingMode = "any" | "book" | "rent";

export function exploreSpaceMatchesListingMode(
  space: { bookable?: boolean; rentable?: boolean },
  mode: CustomerExploreListingMode,
): boolean {
  if (mode === "any") return space.bookable === true || space.rentable === true;
  if (mode === "rent") return space.rentable === true;
  return space.bookable === true;
}

export type CustomerExploreUnitsFilters = {
  search: string;
  countryId: number | "all";
  cityId: number | "all";
  /** When set, restricts to this catalog unit type id */
  unitTypeId?: number;
  listingMode: CustomerExploreListingMode;
};

const PAGE_SIZE = 24;
export const customerExploreUnitsPageSize = PAGE_SIZE;

export function buildCustomerExploreUnitFilter(
  filters: CustomerExploreUnitsFilters,
  scope: CustomerExploreUnitsScope | undefined,
): PrtyUnitFilter {
  const f: PrtyUnitFilter = {
    status: "AVAILABLE",
    reservable: true,
  };
  if (filters.listingMode === "rent") {
    f.rentable = true;
  } else if (filters.listingMode === "book") {
    f.bookable = true;
  }
  const q = filters.search.trim();
  if (q) f.keyword = q;
  if (filters.unitTypeId != null && Number.isFinite(filters.unitTypeId)) {
    f.unitTypeId = filters.unitTypeId;
  }
  if (filters.countryId !== "all") {
    f.countryId = filters.countryId;
  }
  if (filters.cityId !== "all") {
    f.cityId = filters.cityId;
  }
  if (scope?.floorId != null && Number.isFinite(scope.floorId)) {
    f.floorId = scope.floorId;
  }
  if (scope?.buildingId != null && Number.isFinite(scope.buildingId)) {
    f.buildingId = scope.buildingId;
  }
  if (scope?.projectId != null && Number.isFinite(scope.projectId)) {
    f.projectId = scope.projectId;
  }
  return f;
}

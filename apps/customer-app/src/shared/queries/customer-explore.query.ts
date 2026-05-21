import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  type ExploreSpace,
  buildExploreHydrationContext,
  exploreSpacesFromUnits,
} from "@customer-app/features/explore/lib/explore-spaces";
import { loadCustomerExploreCatalogRelations } from "@customer-app/features/explore/lib/customer-explore-catalog-load";
import {
  buildCustomerExploreUnitFilter,
  customerExploreUnitsPageSize,
  exploreSpaceMatchesListingMode,
  type CustomerExploreUnitsFilters,
  type CustomerExploreUnitsScope,
} from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { prtyUnitTypeService } from "@property-management/shared/services/prty-unit-type.service";
import { customerExploreService } from "@customer-app/shared/services/customer-explore.service";
import { customerKeys } from "./customer.query-keys";

export function useExploreSpaces(
  organizationId: number | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: customerKeys.explore.list(organizationId),
    queryFn: () => customerExploreService.listSpaces(),
    enabled: enabled && organizationId != null,
  });
}

export function useExploreCatalogBundle() {
  return useQuery({
    queryKey: customerKeys.explore.catalogBundle(),
    queryFn: async () => {
      const [{ floors, buildings, projects, cities }, unitTypes] = await Promise.all([
        loadCustomerExploreCatalogRelations(),
        prtyUnitTypeService.getAll(),
      ]);
      return {
        floors,
        buildings,
        projects,
        cities,
        unitTypes,
      };
    },
    staleTime: 1000 * 60 * 2,
  });
}

const LANDING_UNITS_PREVIEW = 8;

/** Featured units for the marketing landing page (public property API). */
export function useLandingUnitsPreview() {
  return useQuery({
    queryKey: customerKeys.explore.landingPreview(LANDING_UNITS_PREVIEW),
    queryFn: async (): Promise<ExploreSpace[]> => {
      const [{ floors, buildings, projects, cities }, unitTypes] = await Promise.all([
        loadCustomerExploreCatalogRelations(),
        prtyUnitTypeService.getAll(),
      ]);
      const ctx = buildExploreHydrationContext(
        floors,
        buildings,
        projects,
        cities,
        unitTypes,
      );
      const filter = buildCustomerExploreUnitFilter(
        {
          search: "",
          countryId: "all",
          cityId: "all",
          unitTypeId: undefined,
          listingMode: "book",
        },
        undefined,
      );
      const page = await prtyUnitService.page({
        pageNumber: 1,
        pageSize: LANDING_UNITS_PREVIEW,
        sortBy: "name",
        sortOrder: "ASC",
        filter,
      });
      return exploreSpacesFromUnits(page.data, ctx);
    },
    staleTime: 1000 * 60,
  });
}

export type ExploreUnitsPageChunk = {
  spaces: ExploreSpace[];
  pageNumber: number;
  totalPages: number;
  totalCount: number;
};

export function useExploreUnitsInfinite(
  filters: CustomerExploreUnitsFilters,
  scope: CustomerExploreUnitsScope | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const catalog = useExploreCatalogBundle();

  return useInfiniteQuery({
    queryKey: customerKeys.explore.unitsInfinite({
      s: filters.search,
      c: filters.countryId,
      ci: filters.cityId,
      ut: filters.unitTypeId ?? null,
      m: filters.listingMode,
      p: scope?.projectId ?? null,
      b: scope?.buildingId ?? null,
      f: scope?.floorId ?? null,
    }),
    enabled: enabled && catalog.isSuccess,
    initialPageParam: 1,
    queryFn: async ({ pageParam }): Promise<ExploreUnitsPageChunk> => {
      const bundle = catalog.data!;
      const ctx = buildExploreHydrationContext(
        bundle.floors,
        bundle.buildings,
        bundle.projects,
        bundle.cities,
        bundle.unitTypes,
      );
      const filter = buildCustomerExploreUnitFilter(filters, scope);
      const result = await prtyUnitService.page({
        pageNumber: pageParam as number,
        pageSize: customerExploreUnitsPageSize,
        sortBy: "name",
        sortOrder: "ASC",
        filter,
      });
      let spaces = exploreSpacesFromUnits(result.data, ctx);
      spaces = spaces.filter((s) =>
        exploreSpaceMatchesListingMode(s, filters.listingMode),
      );
      return {
        spaces,
        pageNumber: pageParam as number,
        totalPages: result.totalPages,
        totalCount: result.totalCount,
      };
    },
    getNextPageParam: (last) =>
      last.pageNumber < last.totalPages ? last.pageNumber + 1 : undefined,
  });
}

export function useExploreUnitThumbnailMap(unitIds: string[]) {
  const uniqueSorted = [...new Set(unitIds)].sort();
  const sortedKey = uniqueSorted.join("|");
  return useQuery({
    queryKey: customerKeys.explore.unitThumbKeys(sortedKey),
    queryFn: () => customerExploreService.getUnitFirstStoredKeyMap(uniqueSorted),
    enabled: uniqueSorted.length > 0,
    staleTime: 60_000,
  });
}

export function useExploreSpace(
  unitId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const id = String(unitId ?? "");
  return useQuery({
    queryKey: customerKeys.explore.detail(id),
    queryFn: () => customerExploreService.getSpaceById(id),
    enabled: enabled && id.trim().length > 0,
  });
}

export function useExploreUnitImageStoredKeys(
  unitId: string | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const id = String(unitId ?? "");
  return useQuery({
    queryKey: customerKeys.explore.unitImageStoredKeys(id),
    queryFn: () => customerExploreService.getUnitImageStoredKeys(id),
    enabled,
  });
}

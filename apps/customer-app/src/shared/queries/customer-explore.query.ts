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
  type CustomerExploreListingMode,
  type CustomerExploreUnitsFilters,
  type CustomerExploreUnitsScope,
} from "@customer-app/features/explore/lib/customer-explore-unit-filter";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { prtyUnitTypeService } from "@property-management/shared/services/prty-unit-type.service";
import { customerExploreService } from "@customer-app/shared/services/customer-explore.service";
import { customerKeys } from "./customer.query-keys";

export function useExploreSpaces(options: { enabled?: boolean } = {}) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: customerKeys.explore.list(),
    queryFn: () => customerExploreService.listSpaces(),
    enabled,
  });
}

export function useExploreCatalogBundle() {
  return useQuery({
    queryKey: customerKeys.explore.catalogBundle(),
    queryFn: async () => {
      const [{ floors, buildings, projects, cities }, unitTypesPage] =
        await Promise.all([
          loadCustomerExploreCatalogRelations(),
          prtyUnitTypeService.page({
            pageNumber: 1,
            pageSize: 50,
            sortBy: "type",
            sortOrder: "ASC",
          }),
        ]);
      return {
        floors,
        buildings,
        projects,
        cities,
        unitTypes: unitTypesPage.data,
      };
    },
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
  });
}

const LANDING_UNITS_PREVIEW = 8;

/** Featured units for the marketing landing page (public property API). */
export function useLandingUnitsPreview(
  listingMode: CustomerExploreListingMode = "book",
) {
  const catalog = useExploreCatalogBundle();
  return useQuery({
    queryKey: customerKeys.explore.landingPreview(
      LANDING_UNITS_PREVIEW,
      listingMode,
    ),
    enabled: catalog.isSuccess,
    queryFn: async (): Promise<ExploreSpace[]> => {
      const bundle = catalog.data!;
      const ctx = buildExploreHydrationContext(
        bundle.floors,
        bundle.buildings,
        bundle.projects,
        bundle.cities,
        bundle.unitTypes,
      );
      const filter = buildCustomerExploreUnitFilter(
        {
          search: "",
          countryId: "all",
          cityId: "all",
          unitTypeId: undefined,
          listingMode,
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
  rowCount: number;
};

export function useExploreUnitsInfinite(
  filters: CustomerExploreUnitsFilters,
  scope: CustomerExploreUnitsScope | undefined,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  const catalog = useExploreCatalogBundle();
  const pageSize = customerExploreUnitsPageSize;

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
    staleTime: 30_000,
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
        pageSize,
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
        rowCount: result.data.length,
      };
    },
    getNextPageParam: (last, allPages) => {
      if (last.rowCount === 0) return undefined;
      // API ignored pageSize and dumped a full catalog — do not keep paging.
      if (last.rowCount > pageSize) return undefined;
      if (last.rowCount < pageSize) return undefined;
      if (last.pageNumber >= last.totalPages) return undefined;
      if (allPages.length >= 40) return undefined;
      return last.pageNumber + 1;
    },
  });
}

const thumbMemory = new Map<string, string | null>();

export function useExploreUnitThumbnailMap(unitIds: string[]) {
  const uniqueSorted = [...new Set(unitIds.map((id) => id.trim()).filter(Boolean))];
  const missing = uniqueSorted.filter((id) => !thumbMemory.has(id)).sort();
  const missingKey = missing.join("|");

  const query = useQuery({
    queryKey: customerKeys.explore.unitThumbKeys(missingKey || "none"),
    queryFn: async () => {
      if (missing.length === 0) {
        return Object.fromEntries(
          [...thumbMemory.entries()].filter((entry): entry is [string, string] =>
            Boolean(entry[1]),
          ),
        );
      }
      const fetched = await customerExploreService.getUnitFirstStoredKeyMap(missing);
      for (const id of missing) {
        thumbMemory.set(id, fetched[id] ?? null);
      }
      return Object.fromEntries(
        [...thumbMemory.entries()].filter((entry): entry is [string, string] =>
          Boolean(entry[1]),
        ),
      );
    },
    enabled: missing.length > 0,
    staleTime: 5 * 60_000,
    placeholderData: (previous) => previous,
  });

  const data: Record<string, string> = {};
  for (const id of uniqueSorted) {
    const cached = thumbMemory.get(id);
    if (cached) data[id] = cached;
    else if (query.data?.[id]) data[id] = query.data[id];
  }

  return { ...query, data };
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

import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyProjectService } from "@property-management/shared/services/prty-project.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";

export const HIERARCHY_COMBO_PAGE_SIZE = 5;

const keys = {
  projects: (q: string) => ["room-availability", "projects", q] as const,
  buildings: (projectId: number, q: string) =>
    ["room-availability", "buildings", projectId, q] as const,
  floors: (buildingId: number, q: string) =>
    ["room-availability", "floors", buildingId, q] as const,
  floorLayout: (floorId: number) => ["room-availability", "floor-layout", floorId] as const,
};

function nextPage(lastCount: number, pageSize: number, loadedPages: number, totalPages?: number) {
  if (totalPages != null && loadedPages >= totalPages) return undefined;
  if (lastCount < pageSize) return undefined;
  return loadedPages + 1;
}

export function usePrtyProjectsInfiniteSearch(debouncedQuery: string, enabled: boolean) {
  const q = debouncedQuery.trim();
  return useInfiniteQuery({
    queryKey: keys.projects(q),
    queryFn: ({ pageParam }) =>
      prtyProjectService.page({
        pageNumber: pageParam,
        pageSize: HIERARCHY_COMBO_PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
        filter: q ? { name: q } : undefined,
      }),
    initialPageParam: 1,
    getNextPageParam: (last, all) =>
      nextPage(last.data.length, HIERARCHY_COMBO_PAGE_SIZE, all.length, last.totalPages),
    enabled,
  });
}

export function usePrtyBuildingsInfiniteSearch(
  projectId: number | null,
  debouncedQuery: string,
  enabled: boolean,
) {
  const q = debouncedQuery.trim();
  return useInfiniteQuery({
    queryKey: keys.buildings(projectId ?? 0, q),
    queryFn: ({ pageParam }) =>
      prtyBuildingService.page({
        pageNumber: pageParam,
        pageSize: HIERARCHY_COMBO_PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
        filter: {
          projectId: projectId!,
          ...(q ? { name: q } : {}),
        },
      }),
    initialPageParam: 1,
    getNextPageParam: (last, all) =>
      nextPage(last.data.length, HIERARCHY_COMBO_PAGE_SIZE, all.length, last.totalPages),
    enabled: enabled && projectId != null,
  });
}

export function usePrtyFloorsInfiniteSearch(
  buildingId: number | null,
  debouncedQuery: string,
  enabled: boolean,
) {
  const q = debouncedQuery.trim();
  return useInfiniteQuery({
    queryKey: keys.floors(buildingId ?? 0, q),
    queryFn: ({ pageParam }) =>
      prtyFloorService.page({
        pageNumber: pageParam,
        pageSize: HIERARCHY_COMBO_PAGE_SIZE,
        sortBy: "displayName",
        sortOrder: "ASC",
        filter: {
          buildingId: buildingId!,
          ...(q ? { displayName: q } : {}),
        },
      }),
    initialPageParam: 1,
    getNextPageParam: (last, all) =>
      nextPage(last.data.length, HIERARCHY_COMBO_PAGE_SIZE, all.length, last.totalPages),
    enabled: enabled && buildingId != null,
  });
}

export function usePrtyFloorLayout(floorId: number | null) {
  return useQuery({
    queryKey: keys.floorLayout(floorId ?? 0),
    queryFn: () => prtyFloorService.getById(floorId!),
    enabled: floorId != null,
  });
}

export function usePrtyFloorUnits(floorId: number | null, refreshKey?: number) {
  return useQuery({
    queryKey: ["room-availability", "floor-units", floorId, refreshKey ?? 0] as const,
    queryFn: async () => {
      if (floorId == null) return [];
      const res = await prtyUnitService.page({
        pageNumber: 1,
        pageSize: 500,
        sortBy: "id",
        sortOrder: "ASC",
        filter: { floorId },
      });
      return res.data;
    },
    enabled: floorId != null,
  });
}

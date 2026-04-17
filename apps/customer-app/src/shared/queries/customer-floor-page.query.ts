import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import type { FloorStatusDto } from "@property-management/shared/types/prty-api.types";
import { customerFloorListService } from "@customer-app/shared/services/customer-floor-list.service";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";

const DEFAULT_PAGE_SIZE = 9;

export function useCustomerBuildingsBrief() {
  return useQuery({
    queryKey: customerKeys.explore.buildingsBrief(),
    queryFn: () => prtyBuildingService.getAll(),
  });
}

export type CustomerFloorsInfiniteFilters = {
  search: string;
  buildingId?: number;
  status?: FloorStatusDto | "";
};

export function useCustomerFloorsInfinite(
  filters: CustomerFloorsInfiniteFilters,
  pageSize: number = DEFAULT_PAGE_SIZE,
) {
  const statusFilter: FloorStatusDto | undefined = filters.status
    ? filters.status
    : undefined;

  return useInfiniteQuery({
    queryKey: customerKeys.explore.floorsPage({
      pageSize,
      search: filters.search,
      buildingId: filters.buildingId,
      status: statusFilter ?? "",
    }),
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      customerFloorListService.page(pageParam as number, pageSize, {
        search: filters.search || undefined,
        buildingId: filters.buildingId,
        status: statusFilter,
      }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.data.length === 0) return undefined;
      if (lastPage.data.length < pageSize) return undefined;
      return allPages.length + 1;
    },
  });
}

export { DEFAULT_PAGE_SIZE as customerFloorPageSize };

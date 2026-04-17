import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import type {
  FloorStatusDto,
  PrtyFloorFilter,
  PrtyFloorPageRequest,
} from "@property-management/shared/types/prty-api.types";

export type CustomerFloorListFilters = {
  search?: string;
  buildingId?: number;
  status?: FloorStatusDto;
};

export const customerFloorListService = {
  page(
    pageNumber: number,
    pageSize: number,
    filters: CustomerFloorListFilters,
  ) {
    const filter: PrtyFloorFilter = {};
    if (filters.buildingId != null && Number.isFinite(filters.buildingId)) {
      filter.buildingId = filters.buildingId;
    }
    if (filters.status) {
      filter.status = filters.status;
    }
    const q = filters.search?.trim();
    if (q) {
      filter.displayName = q;
    }

    const body: PrtyFloorPageRequest = {
      pageNumber,
      pageSize,
      sortBy: "displayName",
      sortOrder: "ASC",
      ...(Object.keys(filter).length > 0 ? { filter } : {}),
    };

    return prtyFloorService.page(body);
  },
};

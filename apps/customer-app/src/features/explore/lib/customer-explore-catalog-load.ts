import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyCityService } from "@property-management/shared/services/prty-city.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyProjectService } from "@property-management/shared/services/prty-project.service";
import type {
  PrtyBuildingDto,
  PrtyCityDto,
  PrtyFloorDto,
  PrtyPageResult,
  PrtyProjectDto,
} from "@property-management/shared/types/prty-api.types";

const PAGE_SIZE = 50;
const MAX_PAGES = 20;

async function fetchAllViaPageable<T>(
  loadPage: (pageNumber: number) => Promise<PrtyPageResult<T>>,
): Promise<T[]> {
  let pageNumber = 1;
  const acc: T[] = [];
  while (pageNumber <= MAX_PAGES) {
    const res = await loadPage(pageNumber);
    acc.push(...res.data);
    if (res.data.length === 0 || res.data.length < PAGE_SIZE) break;
    if (pageNumber >= res.totalPages) break;
    pageNumber += 1;
  }
  return acc;
}

/**
 * Loads project/building/floor/city catalogs via pageable (page size 50).
 * Used to hydrate unit listing and browse filters.
 */
export async function loadCustomerExploreCatalogRelations(): Promise<{
  floors: PrtyFloorDto[];
  buildings: PrtyBuildingDto[];
  projects: PrtyProjectDto[];
  cities: PrtyCityDto[];
}> {
  const [floors, buildings, projects, cities] = await Promise.all([
    fetchAllViaPageable((pn) =>
      prtyFloorService.page({
        pageNumber: pn,
        pageSize: PAGE_SIZE,
        sortBy: "displayName",
        sortOrder: "ASC",
      }),
    ),
    fetchAllViaPageable((pn) =>
      prtyBuildingService.page({
        pageNumber: pn,
        pageSize: PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
      }),
    ),
    fetchAllViaPageable((pn) =>
      prtyProjectService.page({
        pageNumber: pn,
        pageSize: PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
      }),
    ),
    fetchAllViaPageable((pn) =>
      prtyCityService.page({
        pageNumber: pn,
        pageSize: PAGE_SIZE,
        sortBy: "name",
        sortOrder: "ASC",
      }),
    ),
  ]);
  return { floors, buildings, projects, cities };
}

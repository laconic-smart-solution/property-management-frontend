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

/** Matches OpenAPI max pageSize on prty page endpoints (api-docs.json). */
const PAGE_SIZE = 500;

async function fetchAllViaPageable<T>(
  loadPage: (pageNumber: number) => Promise<PrtyPageResult<T>>,
): Promise<T[]> {
  let pageNumber = 1;
  const acc: T[] = [];
  while (true) {
    const res = await loadPage(pageNumber);
    acc.push(...res.data);
    if (pageNumber >= res.totalPages || res.data.length === 0) break;
    pageNumber += 1;
  }
  return acc;
}

/**
 * Loads full project/building/floor/city catalogs via POST …/pageable only (no GET list).
 * Used to hydrate unit listing (`units/pageable`) responses.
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

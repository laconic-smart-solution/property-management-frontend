import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyFacilityService } from "@property-management/shared/services/prty-facility.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { prtyUnitTypeService } from "@property-management/shared/services/prty-unit-type.service";
import type {
  PrtyBuildingDto,
  PrtyFacilityDto,
} from "@property-management/shared/types/prty-api.types";
import {
  buildFloorTabs,
  type LoadedFloorTab,
} from "@customer-app/features/floor-plan-viewer/lib/prty-floor-plan-loader";

export type CustomerFloorCatalog = {
  floors: LoadedFloorTab[];
  facilities: PrtyFacilityDto[];
  buildingsById: Map<number, PrtyBuildingDto>;
};

export const customerFloorCatalogService = {
  load: async (): Promise<CustomerFloorCatalog> => {
    const [floorRows, unitRows, buildingRows, facilityRows, unitTypeRows] =
      await Promise.all([
        prtyFloorService.getAll(),
        prtyUnitService.getAll(),
        prtyBuildingService.getAll(),
        prtyFacilityService.getAll(),
        prtyUnitTypeService.getAll(),
      ]);
    const buildingsById = new Map(buildingRows.map((b) => [b.id ?? 0, b]));
    const floors = buildFloorTabs(
      floorRows,
      buildingsById,
      unitRows,
      unitTypeRows,
    );
    return {
      floors,
      facilities: facilityRows,
      buildingsById,
    };
  },
};

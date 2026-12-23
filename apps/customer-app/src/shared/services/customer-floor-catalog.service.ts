import { getAccessToken } from "@repo/auth-shared";
import { prtyClient } from "@property-management/shared/api/prty-client";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import { prtyUnitTypeService } from "@property-management/shared/services/prty-unit-type.service";
import type {
  ApiEnvelope,
  PrtyBuildingDto,
  PrtyFacilityDto,
  PrtyUnitTypeDto,
} from "@property-management/shared/types/prty-api.types";

/** Guests can open floor plans. A missing optional list must not send them to sign-in. */
async function loadOptionalFacilities(): Promise<PrtyFacilityDto[]> {
  try {
    const res = await prtyClient.get<ApiEnvelope<PrtyFacilityDto[]>>("/facilities", {
      skipAuthRefresh: !getAccessToken(),
    } as Parameters<typeof prtyClient.get>[1]);
    const data = res.data.data;
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function loadOptionalUnitTypes(): Promise<PrtyUnitTypeDto[]> {
  try {
    return await prtyUnitTypeService.getAll();
  } catch {
    return [];
  }
}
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
        loadOptionalFacilities(),
        loadOptionalUnitTypes(),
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

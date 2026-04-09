import { useCallback, useEffect, useState } from "react";
import { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyFacilityService } from "@property-management/shared/services/prty-facility.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";
import type { PrtyBuildingDto, PrtyFacilityDto } from "@property-management/shared/types/prty-api.types";
import { buildFloorTabs, type LoadedFloorTab } from "../lib/prty-floor-plan-loader";

export function usePrtyFloorCatalog() {
  const [floors, setFloors] = useState<LoadedFloorTab[]>([]);
  const [facilities, setFacilities] = useState<PrtyFacilityDto[]>([]);
  const [buildingsById, setBuildingsById] = useState<Map<number, PrtyBuildingDto>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [floorRows, unitRows, buildingRows, facilityRows] = await Promise.all([
        prtyFloorService.getAll(),
        prtyUnitService.getAll(),
        prtyBuildingService.getAll(),
        prtyFacilityService.getAll(),
      ]);
      const bMap = new Map(buildingRows.map((b) => [b.id ?? 0, b]));
      setBuildingsById(bMap);
      setFacilities(facilityRows);
      const tabs = buildFloorTabs(floorRows, bMap, unitRows);
      setFloors(tabs);
    } catch (e: unknown) {
      setError(extractApiErrorMessage(e));
      setFloors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return { floors, facilities, buildingsById, loading, error, reload: load };
}

export type { LoadedFloorTab };

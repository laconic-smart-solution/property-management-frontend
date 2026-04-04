import { useMemo } from "react";
import type { PrtyProjectDto } from "@property-management/shared/types/prty-api.types";
import { usePrtyBuildings } from "@property-management/shared/queries/prty-building.query";
import { usePrtyFloors } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyUnits } from "@property-management/shared/queries/prty-unit.query";
import { buildProjectsAggregateMap } from "@property-management/features/projects/lib/compute-project-metrics";

export function usePrtyProjectsAggregates(projects: PrtyProjectDto[]) {
  const buildings = usePrtyBuildings();
  const floors = usePrtyFloors();
  const units = usePrtyUnits();

  const map = useMemo(() => {
    if (!buildings.data || !floors.data || !units.data) {
      return new Map<
        number,
        { buildingCount: number; unitCount: number }
      >();
    }
    return buildProjectsAggregateMap(
      projects,
      buildings.data,
      floors.data,
      units.data,
    );
  }, [projects, buildings.data, floors.data, units.data]);

  const isLoading =
    buildings.isPending || floors.isPending || units.isPending;

  return { map, isLoading };
}

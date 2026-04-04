import { useMemo } from "react";
import { usePrtyBuildings } from "@property-management/shared/queries/prty-building.query";
import { usePrtyFloors } from "@property-management/shared/queries/prty-floor.query";
import { usePrtyUnits } from "@property-management/shared/queries/prty-unit.query";
import {
  computeProjectMetrics,
  type ProjectMetrics,
} from "@property-management/features/projects/lib/compute-project-metrics";

export function usePrtyProjectMetrics(projectId: number | undefined) {
  const buildings = usePrtyBuildings({ enabled: projectId != null });
  const floors = usePrtyFloors({ enabled: projectId != null });
  const units = usePrtyUnits({ enabled: projectId != null });

  const metrics = useMemo((): ProjectMetrics | null => {
    if (
      projectId == null ||
      !buildings.data ||
      !floors.data ||
      !units.data
    ) {
      return null;
    }
    return computeProjectMetrics(
      projectId,
      buildings.data,
      floors.data,
      units.data,
    );
  }, [projectId, buildings.data, floors.data, units.data]);

  const isLoading =
    projectId != null &&
    (buildings.isPending || floors.isPending || units.isPending);

  return {
    metrics,
    isLoading,
    isError: buildings.isError || floors.isError || units.isError,
  };
}

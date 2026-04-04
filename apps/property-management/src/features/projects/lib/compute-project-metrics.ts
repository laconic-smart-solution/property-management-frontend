import type {
  PrtyBuildingDto,
  PrtyFloorDto,
  PrtyProjectDto,
  PrtyUnitDto,
} from "@property-management/shared/types/prty-api.types";

export type ProjectMetrics = {
  buildingCount: number;
  floorCount: number;
  unitCount: number;
  availableUnits: number;
};

export function computeProjectMetrics(
  projectId: number,
  buildings: PrtyBuildingDto[],
  floors: PrtyFloorDto[],
  units: PrtyUnitDto[],
): ProjectMetrics {
  const pBuildings = buildings.filter((b) => b.projectId === projectId);
  const bIds = new Set(
    pBuildings.map((b) => b.id).filter((id): id is number => id != null),
  );
  const pFloors = floors.filter(
    (f) => f.buildingId != null && bIds.has(f.buildingId),
  );
  const fIds = new Set(
    pFloors.map((f) => f.id).filter((id): id is number => id != null),
  );
  const pUnits = units.filter(
    (u) => u.floorId != null && fIds.has(u.floorId),
  );
  const availableUnits = pUnits.filter((u) => u.status === "AVAILABLE").length;
  return {
    buildingCount: pBuildings.length,
    floorCount: pFloors.length,
    unitCount: pUnits.length,
    availableUnits,
  };
}

export function buildProjectsAggregateMap(
  projects: PrtyProjectDto[],
  buildings: PrtyBuildingDto[],
  floors: PrtyFloorDto[],
  units: PrtyUnitDto[],
): Map<number, Pick<ProjectMetrics, "buildingCount" | "unitCount">> {
  const map = new Map<
    number,
    Pick<ProjectMetrics, "buildingCount" | "unitCount">
  >();
  for (const p of projects) {
    if (p.id == null) continue;
    const m = computeProjectMetrics(p.id, buildings, floors, units);
    map.set(p.id, {
      buildingCount: m.buildingCount,
      unitCount: m.unitCount,
    });
  }
  return map;
}

import type { Floor } from "@property-management/types/erd";
import { FloorStatus } from "@property-management/types/erd";

function floorsForBuilding(
  buildingId: string,
  prefix: string,
  count: number,
  baseDisplay: number,
  area: number,
  occ: number,
  status: FloorStatus = FloorStatus.ACTIVE,
): Floor[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `${prefix}-f${i + 1}`,
    building_id: buildingId,
    floor_number: i + 1,
    display_name: `Level ${baseDisplay + i}`,
    total_area_sqm: area,
    max_occupancy: occ,
    status: i === count - 1 && buildingId === "bld-nim-1" ? FloorStatus.RESTRICTED : status,
  }));
}

export const floors: Floor[] = [
  ...floorsForBuilding("bld-siam-a", "bld-siam-a", 4, 8, 980, 120),
  ...floorsForBuilding("bld-siam-b", "bld-siam-b", 3, 3, 920, 100),
  ...floorsForBuilding("bld-nim-1", "bld-nim-1", 5, 5, 880, 110),
  ...floorsForBuilding("bld-nim-2", "bld-nim-2", 3, 2, 520, 60, FloorStatus.CLOSED),
  ...floorsForBuilding("bld-mar-main", "bld-mar-main", 4, 20, 1500, 200),
  ...floorsForBuilding("bld-mar-podium", "bld-mar-podium", 2, 2, 980, 140),
];

import type { UnitStatus } from "@property-management/features/floor-plan/floor-plan.types";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import {
  clusterBlocksByUnit,
  clusterUnitId,
  isStructuralBlock,
} from "../room-availability-floor-plan/lib/group-units";

export type FloorPlanRoom = {
  key: string;
  unitId: number | null;
  code: string;
  name: string;
  status: UnitStatus;
  bookable: boolean;
  rentable: boolean;
  capacity: number | null;
  pricePerMonth: number | null;
  unitTypeName: string | null;
};

export function roomsFromFloorLayout(layout: LayoutJSON): FloorPlanRoom[] {
  const rooms: FloorPlanRoom[] = [];
  for (const [key, blocks] of clusterBlocksByUnit(layout)) {
    const primary = blocks[0];
    if (!primary || isStructuralBlock(primary)) continue;
    const ud = primary.unit_data;
    if (!ud) continue;
    const clustered = clusterUnitId(blocks);
    const rawId = clustered && /^\d+$/.test(clustered) ? clustered : primary.unit_id;
    const parsed = rawId != null ? Number(rawId) : NaN;
    rooms.push({
      key,
      unitId: Number.isFinite(parsed) ? parsed : null,
      code: ud.code,
      name: ud.name,
      status: ud.status,
      bookable: Boolean(ud.bookable),
      rentable: Boolean(ud.rentable),
      capacity: ud.capacity ?? null,
      pricePerMonth: ud.price_per_month ?? null,
      unitTypeName: ud.unitTypeName ?? null,
    });
  }
  rooms.sort((a, b) =>
    (a.code || a.name).localeCompare(b.code || b.name, undefined, { numeric: true }),
  );
  return rooms;
}

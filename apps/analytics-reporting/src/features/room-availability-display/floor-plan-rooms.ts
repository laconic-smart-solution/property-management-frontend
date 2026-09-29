import type { AvailabilityState } from "@analytics-reporting/shared/types/prty-availability-api.types";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import {
  clusterBlocksByUnit,
  clusterUnitId,
  isStructuralBlock,
} from "../room-availability-floor-plan/lib/group-units";
import {
  getMockRoomStatus,
  MOCK_ROOM_SPECS,
} from "./room-availability-booked-mock";

export type FloorPlanRoom = {
  key: string;
  unitId: number | null;
  code: string;
  name: string;
  status: AvailabilityState;
  bookable: boolean;
  rentable: boolean;
  capacity: number | null;
  pricePerMonth: number | null;
  unitTypeName: string | null;
};

export function roomsFromFloorLayout(layout: LayoutJSON, targetDate?: string): FloorPlanRoom[] {
  const rooms: FloorPlanRoom[] = [];
  const selectedIso = targetDate || "2026-09-23";

  for (const [key, blocks] of clusterBlocksByUnit(layout)) {
    const primary = blocks[0];
    if (!primary || isStructuralBlock(primary)) continue;
    const ud = primary.unit_data;
    if (!ud) continue;
    const clustered = clusterUnitId(blocks);
    const rawId = clustered && /^\d+$/.test(clustered) ? clustered : primary.unit_id;
    const parsed = rawId != null ? Number(rawId) : NaN;

    const status = getMockRoomStatus(ud.code, ud.name, selectedIso, ud.status);
    const isOccupied = status === "OCCUPIED";
    const isUnderMaintenance = status === "MAINTENANCE";

    const specOverride =
      (ud.code ? MOCK_ROOM_SPECS[ud.code] : undefined) ||
      (ud.name ? MOCK_ROOM_SPECS[ud.name] : undefined);

    const bookable = specOverride
      ? specOverride.bookable
      : isOccupied || isUnderMaintenance
        ? false
        : Boolean(ud.bookable ?? true);

    const rentable = specOverride
      ? specOverride.rentable
      : isUnderMaintenance
        ? false
        : isOccupied
          ? true
          : Boolean(ud.rentable ?? true);

    const capacity =
      specOverride?.capacity ?? ud.capacity ?? (isOccupied ? 12 : isUnderMaintenance ? 0 : 6);

    const pricePerMonth =
      specOverride?.pricePerMonth ?? ud.price_per_month ?? (isOccupied ? 45000 : 35940);

    const unitTypeName =
      specOverride?.unitTypeName ??
      ud.unitTypeName ??
      (isOccupied
        ? "Private Executive Suite"
        : isUnderMaintenance
          ? "Facility Utility / Maintenance Unit"
          : "City-view Office");

    rooms.push({
      key,
      unitId: Number.isFinite(parsed) ? parsed : null,
      code: ud.code,
      name: ud.name,
      status,
      bookable,
      rentable,
      capacity,
      pricePerMonth,
      unitTypeName,
    });
  }
  rooms.sort((a, b) =>
    (a.code || a.name).localeCompare(b.code || b.name, undefined, { numeric: true }),
  );
  return rooms;
}

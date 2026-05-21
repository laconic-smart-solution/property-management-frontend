import type { Unit } from "@property-management/types/erd";
import { UnitStatus, UnitType } from "@property-management/types/erd";
import { floors } from "@property-management/mock/floors";

const typeCycle: UnitType[] = [
  UnitType.HOT_DESK,
  UnitType.DEDICATED_DESK,
  UnitType.MEETING_ROOM,
  UnitType.PRIVATE_OFFICE,
  UnitType.EVENT_SPACE,
  UnitType.PHONE_BOOTH,
];

function unitsForFloor(floorId: string, seed: number, count = 7): Unit[] {
  return Array.from({ length: count }, (_, i) => {
    const t = typeCycle[(seed + i) % typeCycle.length];
    const statusRoll = (seed + i) % 11;
    const status =
      statusRoll === 0
        ? UnitStatus.MAINTENANCE
        : statusRoll === 1
          ? UnitStatus.DISABLED
          : UnitStatus.AVAILABLE;
    return {
      id: `${floorId}-u${i + 1}`,
      floor_id: floorId,
      code: `${floorId.split("-").pop()?.toUpperCase()}-${String(i + 1).padStart(2, "0")}`,
      name: `${t.replaceAll("_", " ")} ${i + 1}`,
      type: t,
      capacity: t === UnitType.MEETING_ROOM ? 8 : t === UnitType.PHONE_BOOTH ? 1 : t === UnitType.PRIVATE_OFFICE ? 4 : 1,
      price_per_minute: t === UnitType.EVENT_SPACE ? 10 : t === UnitType.MEETING_ROOM ? 6 : 2,
      total_area_sqm: t === UnitType.EVENT_SPACE ? 85 : t === UnitType.MEETING_ROOM ? 28 : t === UnitType.PRIVATE_OFFICE ? 22 : 6,
      bookable: t === UnitType.PHONE_BOOTH ? false : i % 4 !== 0,
      rentable: t === UnitType.PHONE_BOOTH ? true : i % 4 === 0,
      is_facility: t === UnitType.EVENT_SPACE || i % 9 === 0,
      need_approval: true,
      status,
    };
  });
}

export const units: Unit[] = floors.flatMap((f, idx) =>
  unitsForFloor(f.id, idx + 3, 6 + (idx % 3)),
);

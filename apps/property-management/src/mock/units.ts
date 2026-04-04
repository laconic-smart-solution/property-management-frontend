import type { Unit } from "@property-management/types/erd";
import {
  UnitCategory,
  UnitStatus,
  UnitType,
} from "@property-management/types/erd";
import { floors } from "@property-management/mock/floors";

const typeCycle: UnitType[] = [
  UnitType.HOT_DESK,
  UnitType.DEDICATED_DESK,
  UnitType.MEETING_ROOM,
  UnitType.PRIVATE_OFFICE,
  UnitType.EVENT_SPACE,
  UnitType.PHONE_BOOTH,
];

const categoryFor: Record<UnitType, UnitCategory> = {
  [UnitType.HOT_DESK]: UnitCategory.WORK,
  [UnitType.DEDICATED_DESK]: UnitCategory.WORK,
  [UnitType.MEETING_ROOM]: UnitCategory.MEETING,
  [UnitType.PRIVATE_OFFICE]: UnitCategory.WORK,
  [UnitType.EVENT_SPACE]: UnitCategory.EVENT,
  [UnitType.PHONE_BOOTH]: UnitCategory.SUPPORT,
};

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
      category: categoryFor[t],
      capacity: t === UnitType.MEETING_ROOM ? 8 : t === UnitType.PHONE_BOOTH ? 1 : t === UnitType.PRIVATE_OFFICE ? 4 : 1,
      total_area_sqm: t === UnitType.EVENT_SPACE ? 85 : t === UnitType.MEETING_ROOM ? 28 : t === UnitType.PRIVATE_OFFICE ? 22 : 6,
      is_reservable: t !== UnitType.PHONE_BOOTH,
      is_bookable: true,
      need_approval: t === UnitType.EVENT_SPACE || t === UnitType.MEETING_ROOM,
      status,
    };
  });
}

export const units: Unit[] = floors.flatMap((f, idx) =>
  unitsForFloor(f.id, idx + 3, 6 + (idx % 3)),
);

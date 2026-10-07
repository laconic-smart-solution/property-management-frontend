import type { AvailabilityState } from "@analytics-reporting/shared/types/prty-availability-api.types";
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
  status: AvailabilityState;
  bookable: boolean;
  rentable: boolean;
  isFacility: boolean;
  capacity: number | null;
  pricePerHour: number | null;
  pricePerDay: number | null;
  pricePerMonth: number | null;
  totalAreaSqm: number | null;
  unitTypeName: string | null;
  availableFromTime?: string | null;
  availableToTime?: string | null;
};

export function roomsFromFloorLayout(
  layout: LayoutJSON,
  targetDate?: string,
  bookedUnitIds?: Set<number>,
  rentedUnitIds?: Set<number>,
): FloorPlanRoom[] {
  const rooms: FloorPlanRoom[] = [];

  for (const [key, blocks] of clusterBlocksByUnit(layout)) {
    const primary = blocks[0];
    if (!primary || isStructuralBlock(primary)) continue;
    const ud = primary.unit_data;
    if (!ud) continue;
    const clustered = clusterUnitId(blocks);
    const rawId = clustered && /^\d+$/.test(clustered) ? clustered : primary.unit_id;
    const parsed = rawId != null ? Number(rawId) : NaN;
    const unitId = Number.isFinite(parsed) ? parsed : null;

    const udRaw = ud as unknown as Record<string, unknown>;
    const isFacility =
      udRaw.is_facility === true ||
      udRaw.isFacility === true ||
      udRaw.facility === true ||
      ud.unitTypeName?.toLowerCase().includes("facility") === true ||
      (ud.bookable === false && ud.rentable === false);

    let status: AvailabilityState = isFacility ? "DISABLED" : "AVAILABLE";
    if (!isFacility) {
      if (unitId != null && rentedUnitIds?.has(unitId)) {
        status = "OCCUPIED";
      } else if (unitId != null && bookedUnitIds?.has(unitId)) {
        status = "BOOKED";
      }
    }

    const isOccupied = status === "OCCUPIED";

    const bookable = isFacility || isOccupied ? false : Boolean(ud.bookable ?? true);
    const rentable = isFacility ? false : isOccupied ? true : Boolean(ud.rentable ?? true);
    const capacity = ud.capacity ?? (isFacility ? 0 : 6);

    const pricePerHour =
      typeof udRaw.price_per_hour === "number"
        ? udRaw.price_per_hour
        : typeof udRaw.price_per_minute === "number"
          ? udRaw.price_per_minute * 60
          : typeof udRaw.pricePerMinute === "number"
            ? udRaw.pricePerMinute * 60
            : 500;

    const pricePerDay =
      typeof udRaw.price_per_day === "number"
        ? udRaw.price_per_day
        : typeof udRaw.pricePerDay === "number"
          ? udRaw.pricePerDay
          : null;

    const pricePerMonth =
      typeof udRaw.price_per_month === "number"
        ? udRaw.price_per_month
        : typeof udRaw.pricePerMonth === "number"
          ? udRaw.pricePerMonth
          : null;

    const totalAreaSqm =
      typeof udRaw.total_area_sqm === "number"
        ? udRaw.total_area_sqm
        : typeof udRaw.totalAreaSqm === "number"
          ? udRaw.totalAreaSqm
          : null;

    const unitTypeName =
      ud.unitTypeName ??
      (isFacility
        ? "Facility Area"
        : isOccupied
          ? "Private Executive Suite"
          : "Commercial Unit");

    const availableFromTime =
      (typeof ud.available_from_time === "string" && ud.available_from_time.trim()) ||
      (typeof udRaw.availableFromTime === "string" && (udRaw.availableFromTime as string).trim()) ||
      (typeof udRaw.available_from_time === "string" && (udRaw.available_from_time as string).trim()) ||
      null;
    const availableToTime =
      (typeof ud.available_to_time === "string" && ud.available_to_time.trim()) ||
      (typeof udRaw.availableToTime === "string" && (udRaw.availableToTime as string).trim()) ||
      (typeof udRaw.available_to_time === "string" && (udRaw.available_to_time as string).trim()) ||
      null;

    rooms.push({
      key,
      unitId: Number.isFinite(parsed) ? parsed : null,
      code: ud.code,
      name: ud.name,
      status,
      bookable,
      rentable,
      isFacility: Boolean(isFacility),
      capacity,
      pricePerHour,
      pricePerDay,
      pricePerMonth,
      totalAreaSqm,
      unitTypeName,
      availableFromTime,
      availableToTime,
    });
  }
  rooms.sort((a, b) =>
    (a.code || a.name).localeCompare(b.code || b.name, undefined, { numeric: true }),
  );
  return rooms;
}

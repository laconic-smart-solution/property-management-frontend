import type { AvailabilityState } from "@analytics-reporting/shared/types/prty-availability-api.types";
import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";
import type { PrtyUnitDto } from "@property-management/shared/types/prty-api.types";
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
  dbUnits?: PrtyUnitDto[],
): FloorPlanRoom[] {
  const rooms: FloorPlanRoom[] = [];

  const dbUnitsById = new Map<number, PrtyUnitDto>();
  const dbUnitsByCode = new Map<string, PrtyUnitDto>();
  if (dbUnits) {
    for (const u of dbUnits) {
      if (u.id != null) dbUnitsById.set(u.id, u);
      if (u.code) dbUnitsByCode.set(u.code.trim().toUpperCase(), u);
    }
  }

  for (const [key, blocks] of clusterBlocksByUnit(layout)) {
    const primary = blocks[0];
    if (!primary || isStructuralBlock(primary)) continue;
    const ud = primary.unit_data;
    if (!ud) continue;
    const clustered = clusterUnitId(blocks);
    const rawId = clustered && /^\d+$/.test(clustered) ? clustered : primary.unit_id;
    const parsed = rawId != null ? Number(rawId) : NaN;
    let unitId = Number.isFinite(parsed) ? parsed : null;
    const layoutCode = ud.code ? String(ud.code).trim() : null;

    const dbUnit =
      (unitId != null ? dbUnitsById.get(unitId) : undefined) ??
      (layoutCode ? dbUnitsByCode.get(layoutCode.toUpperCase()) : undefined);

    if (dbUnit?.id != null) {
      unitId = dbUnit.id;
    }

    const udRaw = ud as unknown as Record<string, unknown>;
    const isFacility = Boolean(
      dbUnit?.facility ??
      (udRaw.is_facility === true ||
       udRaw.isFacility === true ||
       udRaw.facility === true ||
       ud.unitTypeName?.toLowerCase().includes("facility") === true)
    );

    const rawStatus = String(dbUnit?.status ?? udRaw.status ?? ud.status ?? "").toUpperCase();
    let status: AvailabilityState = "AVAILABLE";
    if (isFacility) {
      status = "DISABLED";
    } else if (rawStatus === "MAINTENANCE") {
      status = "MAINTENANCE";
    } else if (rawStatus === "ON_HOLD") {
      status = "ON_HOLD";
    } else if (rawStatus === "DISABLED") {
      status = "DISABLED";
    } else if (rawStatus === "OCCUPIED" || (unitId != null && rentedUnitIds?.has(unitId))) {
      status = "OCCUPIED";
    } else if (rawStatus === "BOOKED" || (unitId != null && bookedUnitIds?.has(unitId))) {
      status = "BOOKED";
    } else {
      status = "AVAILABLE";
    }

    const isOccupied = status === "OCCUPIED";

    const bookable = Boolean(dbUnit?.bookable ?? (ud.bookable === true || udRaw.bookable === true));
    const rentable = Boolean(dbUnit?.rentable ?? (ud.rentable === true || udRaw.rentable === true));
    const capacity = dbUnit?.capacity ?? ud.capacity ?? (isFacility ? 0 : 6);

    const pricePerHour =
      typeof dbUnit?.pricePerMinute === "number" && dbUnit.pricePerMinute > 0
        ? Math.round(dbUnit.pricePerMinute * 60)
        : typeof udRaw.price_per_hour === "number"
          ? udRaw.price_per_hour
          : typeof udRaw.price_per_minute === "number"
            ? udRaw.price_per_minute * 60
            : typeof udRaw.pricePerMinute === "number"
              ? udRaw.pricePerMinute * 60
              : null;

    const pricePerDay =
      dbUnit?.pricePerDay != null
        ? dbUnit.pricePerDay
        : typeof udRaw.price_per_day === "number"
          ? udRaw.price_per_day
          : typeof udRaw.pricePerDay === "number"
            ? udRaw.pricePerDay
            : null;

    const pricePerMonth =
      dbUnit?.pricePerMonth != null
        ? dbUnit.pricePerMonth
        : typeof udRaw.price_per_month === "number"
          ? udRaw.price_per_month
          : typeof udRaw.pricePerMonth === "number"
            ? udRaw.pricePerMonth
            : null;

    const totalAreaSqm =
      dbUnit?.totalAreaSqm != null
        ? dbUnit.totalAreaSqm
        : typeof udRaw.total_area_sqm === "number"
          ? udRaw.total_area_sqm
          : typeof udRaw.totalAreaSqm === "number"
            ? udRaw.totalAreaSqm
            : null;

    const unitTypeName =
      (typeof (dbUnit as unknown as { unitTypeName?: string })?.unitTypeName === "string" &&
        (dbUnit as unknown as { unitTypeName?: string }).unitTypeName) ||
      (typeof dbUnit?.type === "string" && dbUnit.type) ||
      (typeof dbUnit?.category === "string" && dbUnit.category) ||
      ud.unitTypeName ||
      (isFacility
        ? "Facility Area"
        : isOccupied
          ? "Private Executive Suite"
          : "Commercial Unit");

    const availableFromTime =
      (typeof dbUnit?.availableFromTime === "string" && dbUnit.availableFromTime.trim()) ||
      (typeof ud.available_from_time === "string" && ud.available_from_time.trim()) ||
      (typeof udRaw.availableFromTime === "string" && (udRaw.availableFromTime as string).trim()) ||
      (typeof udRaw.available_from_time === "string" && (udRaw.available_from_time as string).trim()) ||
      null;

    const availableToTime =
      (typeof dbUnit?.availableToTime === "string" && dbUnit.availableToTime.trim()) ||
      (typeof ud.available_to_time === "string" && ud.available_to_time.trim()) ||
      (typeof udRaw.availableToTime === "string" && (udRaw.availableToTime as string).trim()) ||
      (typeof udRaw.available_to_time === "string" && (udRaw.available_to_time as string).trim()) ||
      null;

    rooms.push({
      key,
      unitId,
      code: dbUnit?.code ?? ud.code,
      name: dbUnit?.name ?? ud.name,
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

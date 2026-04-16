import { bookingService } from "@repo/booking-reservation";
import type { Rate } from "@repo/booking-reservation";
import type {
  PrtyBuildingDto,
  PrtyFloorDto,
  PrtyUnitDto,
} from "@property-management/shared/types/prty-api.types";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";

export type ExploreSpace = {
  id: string;
  bookingUnitId: string;
  name: string;
  projectName: string;
  buildingName: string;
  floorLabel: string;
  type: string;
  capacity: number;
  areaSqm: number;
  availability: "available" | "limited" | "unavailable";
  hourlyThb: number;
  pricePerMinute: number;
  minimumReservationTimeHours: number;
  availableFromTime: string;
  availableToTime: string;
  needApproval: boolean;
};

const TYPE_LABEL: Record<string, string> = {
  HOT_DESK: "Hot Desk",
  DEDICATED_DESK: "Dedicated Desk",
  MEETING_ROOM: "Meeting Room",
  PRIVATE_OFFICE: "Private Office",
  EVENT_SPACE: "Event Space",
  PHONE_BOOTH: "Phone Booth",
};

function toLabelType(type: string | undefined): string {
  if (!type) return "Space";
  return TYPE_LABEL[type] ?? type.replaceAll("_", " ");
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function pickHourlyRate(unitId: string, rates: Rate[]): number {
  const unitRates = rates.filter((r) => r.unit_id === unitId && r.status === "ACTIVE");
  if (unitRates.length === 0) return 200;
  const today = todayIsoDate();
  const current = unitRates.filter(
    (r) => r.effective_from <= today && today <= r.effective_to,
  );
  const source = current.length > 0 ? current : unitRates;
  const daily = source.find((r) => r.rate_type === "DAILY");
  if (daily) return Math.max(80, Math.round(daily.amount));
  return Math.max(80, Math.round(source[0]?.amount ?? 200));
}

function currentBlackoutByUnit(
  unitId: string,
  blackouts: Array<{ unit_id: string; start_date: string; end_date: string }>,
): boolean {
  const today = todayIsoDate();
  return blackouts.some(
    (b) => b.unit_id === unitId && b.start_date <= today && today <= b.end_date,
  );
}

function mapSpace(
  unit: PrtyUnitDto,
  floor: PrtyFloorDto | undefined,
  building: PrtyBuildingDto | undefined,
  rates: Rate[],
  blackouts: Array<{ unit_id: string; start_date: string; end_date: string }>,
): ExploreSpace | null {
  const id = unit.id != null ? String(unit.id) : "";
  if (!id) return null;
  if (unit.status === "DISABLED") return null;
  const canBook = unit.bookable !== false && unit.reservable !== false;
  const blackout = currentBlackoutByUnit(id, blackouts);
  const availability: ExploreSpace["availability"] = blackout
    ? "unavailable"
    : canBook
      ? "available"
      : "limited";

  const floorLabel =
    floor?.displayName?.trim() ||
    (floor?.floorNumber != null ? `Floor ${floor.floorNumber}` : "Floor");
  const hourlyThb = pickHourlyRate(id, rates);
  const pricePerMinute = Number(
    (unit.pricePerMinute ?? Math.max(1, hourlyThb / 60)).toFixed(2),
  );
  return {
    id,
    bookingUnitId: unit.code?.trim() || id,
    name: unit.name?.trim() || unit.code?.trim() || `Unit ${id}`,
    projectName: building?.projectName?.trim() || "Project",
    buildingName: building?.name?.trim() || building?.code?.trim() || "Building",
    floorLabel,
    type: toLabelType(unit.type),
    capacity: unit.capacity ?? 1,
    areaSqm: Math.max(1, Math.round(unit.totalAreaSqm ?? 10)),
    availability,
    hourlyThb,
    pricePerMinute,
    minimumReservationTimeHours: Math.max(1, unit.minimumReservationTimeHours ?? 1),
    availableFromTime: unit.availableFromTime ?? "09:00:00",
    availableToTime: unit.availableToTime ?? "18:00:00",
    needApproval: unit.needApproval ?? false,
  };
}

export async function loadExploreSpaces(): Promise<ExploreSpace[]> {
  const [units, floors, buildings, rates, blackouts] = await Promise.all([
    prtyUnitService.getAll(),
    prtyFloorService.getAll(),
    prtyBuildingService.getAll(),
    bookingService.listRates(),
    bookingService.listBlackouts(),
  ]);
  const floorById = new Map<number, PrtyFloorDto>();
  const buildingById = new Map<number, PrtyBuildingDto>();
  for (const f of floors) if (f.id != null) floorById.set(f.id, f);
  for (const b of buildings) if (b.id != null) buildingById.set(b.id, b);

  return units
    .map((u) => {
      const floor = u.floorId != null ? floorById.get(u.floorId) : undefined;
      const building =
        floor?.buildingId != null ? buildingById.get(floor.buildingId) : undefined;
      return mapSpace(u, floor, building, rates, blackouts);
    })
    .filter((x): x is ExploreSpace => x != null);
}

export async function loadExploreSpaceById(
  unitId: string | undefined,
): Promise<ExploreSpace | undefined> {
  if (!unitId) return undefined;
  const numericId = Number(unitId);
  if (!Number.isFinite(numericId)) return undefined;

  const unit = await prtyUnitService.getById(numericId);
  const [rates, blackouts] = await Promise.all([
    bookingService.listRates(),
    bookingService.listBlackouts(),
  ]);
  const floor =
    unit.floorId != null ? await prtyFloorService.getById(unit.floorId) : undefined;
  const building =
    floor?.buildingId != null
      ? await prtyBuildingService.getById(floor.buildingId)
      : undefined;
  return mapSpace(unit, floor, building, rates, blackouts) ?? undefined;
}

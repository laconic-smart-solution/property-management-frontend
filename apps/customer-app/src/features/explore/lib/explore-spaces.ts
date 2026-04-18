import { bookingService } from "@repo/booking-reservation";
import type { Blackout, Rate } from "@repo/booking-reservation";
import type {
  PrtyBuildingDto,
  PrtyCityDto,
  PrtyFloorDto,
  PrtyProjectDto,
  PrtyUnitDto,
  PrtyUnitTypeDto,
  UnitTypeDto,
} from "@property-management/shared/types/prty-api.types";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyCityService } from "@property-management/shared/services/prty-city.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyProjectService } from "@property-management/shared/services/prty-project.service";
import { prtyUnitTypeService } from "@property-management/shared/services/prty-unit-type.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";

export type ExploreSpace = {
  id: string;
  bookingUnitId: string;
  name: string;
  projectName: string;
  buildingName: string;
  floorLabel: string;
  /** Display label for unit type (from /unit-types or legacy enum) */
  type: string;
  unitTypeId?: number;
  /** Color from unit type API (e.g. hex) */
  unitTypeColor?: string;
  capacity: number;
  areaSqm: number;
  availability: "available" | "limited" | "unavailable";
  hourlyThb: number;
  pricePerMinute: number;
  minimumReservationTimeHours: number;
  availableFromTime: string;
  availableToTime: string;
  needApproval: boolean;
  projectId?: number;
  buildingId?: number;
  floorId?: number;
  cityId?: number;
  countryId?: number;
  cityName: string;
  countryName: string;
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
  const unitRates = rates.filter(
    (r) => r.unit_id === unitId && r.status === "ACTIVE",
  );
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

/** Booking feeds for pricing / blackout hints; empty when API is unavailable (e.g. anonymous). */
export async function loadExploreBookingFeeds(): Promise<{
  rates: Rate[];
  blackouts: Blackout[];
}> {
  const [rates, blackouts] = await Promise.all([
    (async (): Promise<Rate[]> => {
      try {
        return await bookingService.listRates();
      } catch {
        return [];
      }
    })(),
    (async (): Promise<Blackout[]> => {
      try {
        return await bookingService.listBlackouts();
      } catch {
        return [];
      }
    })(),
  ]);
  return { rates, blackouts };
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
  project: PrtyProjectDto | undefined,
  city: PrtyCityDto | undefined,
  unitType: PrtyUnitTypeDto | undefined,
  rates: Rate[],
  blackouts: Array<{ unit_id: string; start_date: string; end_date: string }>,
): ExploreSpace | null {
  const id = unit.id != null ? String(unit.id) : "";
  if (!id) return null;
  if (unit.status != null && unit.status !== "AVAILABLE") return null;
  const canBook = unit.bookable !== false && unit.reservable !== false;
  const blackout = currentBlackoutByUnit(id, blackouts);
  const availability: ExploreSpace["availability"] = blackout
    ? "unavailable"
    : canBook
      ? "available"
      : "limited";

  const floorLabel =
    unit.floorDisplayName?.trim() ||
    floor?.displayName?.trim() ||
    (floor?.floorNumber != null ? `Floor ${floor.floorNumber}` : "Floor");
  const hourlyThb = pickHourlyRate(id, rates);
  const pricePerMinute = Number(
    (unit.pricePerMinute ?? Math.max(1, hourlyThb / 60)).toFixed(2),
  );
  const cityName = project?.cityName?.trim() || city?.name?.trim() || "";
  const countryName = city?.countryName?.trim() || "";
  const cityId = project?.cityId ?? city?.id;
  const countryId = city?.countryId;
  const floorId = unit.floorId ?? floor?.id;
  const buildingId = floor?.buildingId ?? building?.id;
  const projectId = building?.projectId ?? project?.id;
  const legacyEnum = unit.type;
  const typeLabel =
    unitType?.type?.trim() ||
    (legacyEnum ? toLabelType(legacyEnum) : "") ||
    "Space";
  const resolvedUnitTypeId = unit.unitTypeId ?? unitType?.id;
  const typeColor = unitType?.color?.trim();
  return {
    id,
    bookingUnitId: unit.code?.trim() || id,
    name: unit.name?.trim() || unit.code?.trim() || `Unit ${id}`,
    projectName:
      building?.projectName?.trim() || project?.name?.trim() || "Project",
    buildingName:
      building?.name?.trim() || building?.code?.trim() || "Building",
    floorLabel,
    type: typeLabel,
    unitTypeId:
      resolvedUnitTypeId != null && Number.isFinite(resolvedUnitTypeId)
        ? resolvedUnitTypeId
        : undefined,
    unitTypeColor: typeColor || undefined,
    capacity: unit.capacity ?? 1,
    areaSqm: Math.max(1, Math.round(unit.totalAreaSqm ?? 10)),
    availability,
    hourlyThb,
    pricePerMinute,
    minimumReservationTimeHours: Math.max(
      1,
      unit.minimumReservationTimeHours ?? 1,
    ),
    availableFromTime: unit.availableFromTime ?? "09:00:00",
    availableToTime: unit.availableToTime ?? "18:00:00",
    needApproval: unit.needApproval ?? false,
    projectId:
      projectId != null && Number.isFinite(projectId) ? projectId : undefined,
    buildingId:
      buildingId != null && Number.isFinite(buildingId)
        ? buildingId
        : undefined,
    floorId: floorId != null && Number.isFinite(floorId) ? floorId : undefined,
    cityId: cityId != null && Number.isFinite(cityId) ? cityId : undefined,
    countryId:
      countryId != null && Number.isFinite(countryId) ? countryId : undefined,
    cityName,
    countryName,
  };
}

export async function loadExploreSpaces(): Promise<ExploreSpace[]> {
  const [units, floors, buildings, projects, cities, unitTypes, bookingFeeds] =
    await Promise.all([
      prtyUnitService.getAll(),
      prtyFloorService.getAll(),
      prtyBuildingService.getAll(),
      prtyProjectService.getAll(),
      prtyCityService.getAll(),
      prtyUnitTypeService.getAll(),
      loadExploreBookingFeeds(),
    ]);
  const { rates, blackouts } = bookingFeeds;
  const floorById = new Map<number, PrtyFloorDto>();
  const buildingById = new Map<number, PrtyBuildingDto>();
  const projectById = new Map<number, PrtyProjectDto>();
  const cityById = new Map<number, PrtyCityDto>();
  const unitTypeById = new Map<number, PrtyUnitTypeDto>();
  for (const f of floors) if (f.id != null) floorById.set(f.id, f);
  for (const b of buildings) if (b.id != null) buildingById.set(b.id, b);
  for (const p of projects) if (p.id != null) projectById.set(p.id, p);
  for (const c of cities) if (c.id != null) cityById.set(c.id, c);
  for (const t of unitTypes) if (t.id != null) unitTypeById.set(t.id, t);

  return units
    .map((u) => {
      const floor = u.floorId != null ? floorById.get(u.floorId) : undefined;
      const building =
        floor?.buildingId != null
          ? buildingById.get(floor.buildingId)
          : undefined;
      const project =
        building?.projectId != null
          ? projectById.get(building.projectId)
          : undefined;
      const city =
        project?.cityId != null ? cityById.get(project.cityId) : undefined;
      const ut =
        u.unitTypeId != null ? unitTypeById.get(u.unitTypeId) : undefined;
      return mapSpace(u, floor, building, project, city, ut, rates, blackouts);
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
  const { rates, blackouts } = await loadExploreBookingFeeds();
  const floor =
    unit.floorId != null
      ? await prtyFloorService.getById(unit.floorId)
      : undefined;
  const building =
    floor?.buildingId != null
      ? await prtyBuildingService.getById(floor.buildingId)
      : undefined;
  const project =
    building?.projectId != null
      ? await prtyProjectService.getById(building.projectId)
      : undefined;
  const city =
    project?.cityId != null
      ? await prtyCityService.getById(project.cityId)
      : undefined;
  const unitType =
    unit.unitTypeId != null
      ? await prtyUnitTypeService.getById(unit.unitTypeId)
      : undefined;
  return (
    mapSpace(
      unit,
      floor,
      building,
      project,
      city,
      unitType,
      rates,
      blackouts,
    ) ?? undefined
  );
}

export type ExploreHydrationContext = {
  floorById: Map<number, PrtyFloorDto>;
  buildingById: Map<number, PrtyBuildingDto>;
  projectById: Map<number, PrtyProjectDto>;
  cityById: Map<number, PrtyCityDto>;
  unitTypeById: Map<number, PrtyUnitTypeDto>;
  rates: Rate[];
  blackouts: Array<{ unit_id: string; start_date: string; end_date: string }>;
};

export function buildExploreHydrationContext(
  floors: PrtyFloorDto[],
  buildings: PrtyBuildingDto[],
  projects: PrtyProjectDto[],
  cities: PrtyCityDto[],
  unitTypes: PrtyUnitTypeDto[],
  // rates: Rate[],
  // blackouts: Array<{ unit_id: string; start_date: string; end_date: string }>,
): ExploreHydrationContext {
  const floorById = new Map<number, PrtyFloorDto>();
  const buildingById = new Map<number, PrtyBuildingDto>();
  const projectById = new Map<number, PrtyProjectDto>();
  const cityById = new Map<number, PrtyCityDto>();
  const unitTypeById = new Map<number, PrtyUnitTypeDto>();
  for (const f of floors) if (f.id != null) floorById.set(f.id, f);
  for (const b of buildings) if (b.id != null) buildingById.set(b.id, b);
  for (const p of projects) if (p.id != null) projectById.set(p.id, p);
  for (const c of cities) if (c.id != null) cityById.set(c.id, c);
  for (const t of unitTypes) if (t.id != null) unitTypeById.set(t.id, t);
  return {
    floorById,
    buildingById,
    projectById,
    cityById,
    unitTypeById,
    rates: [],
    blackouts: [],
  };
}

export function exploreSpacesFromUnits(
  units: PrtyUnitDto[],
  ctx: ExploreHydrationContext,
): ExploreSpace[] {
  return units
    .map((u) => {
      const floor =
        u.floorId != null ? ctx.floorById.get(u.floorId) : undefined;
      const building =
        floor?.buildingId != null
          ? ctx.buildingById.get(floor.buildingId)
          : undefined;
      const project =
        building?.projectId != null
          ? ctx.projectById.get(building.projectId)
          : undefined;
      const city =
        project?.cityId != null ? ctx.cityById.get(project.cityId) : undefined;
      const ut =
        u.unitTypeId != null ? ctx.unitTypeById.get(u.unitTypeId) : undefined;
      return mapSpace(
        u,
        floor,
        building,
        project,
        city,
        ut,
        ctx.rates,
        ctx.blackouts,
      );
    })
    .filter((x): x is ExploreSpace => x != null);
}

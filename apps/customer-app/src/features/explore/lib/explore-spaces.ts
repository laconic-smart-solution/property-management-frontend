import type {
  PrtyBuildingDto,
  PrtyCityDto,
  PrtyFloorDto,
  PrtyProjectDto,
  PrtyUnitDto,
  PrtyUnitTypeDto,
} from "@property-management/shared/types/prty-api.types";
import { loadCustomerExploreCatalogRelations } from "@customer-app/features/explore/lib/customer-explore-catalog-load";
import { exploreListedHourlyThb } from "@customer-app/features/explore/lib/explore-price-rounding";
import { prtyBuildingService } from "@property-management/shared/services/prty-building.service";
import { prtyCityService } from "@property-management/shared/services/prty-city.service";
import { prtyFloorService } from "@property-management/shared/services/prty-floor.service";
import { prtyProjectService } from "@property-management/shared/services/prty-project.service";
import { prtyUnitTypeService } from "@property-management/shared/services/prty-unit-type.service";
import { prtyUnitService } from "@property-management/shared/services/prty-unit.service";

export type ExploreSpace = {
  id: string;
  /** Legacy primary label; listing mode drives browse UI when both flags are set. */
  usageKind: "book" | "rent";
  bookable: boolean;
  rentable: boolean;
  bookingUnitId: string;
  name: string;
  projectName: string;
  buildingName: string;
  floorLabel: string;
  /** Display label for unit type (from code-value-types with category UNIT_TYPE, or legacy enum) */
  type: string;
  unitTypeId?: number;
  /** Color from unit type API (e.g. hex) */
  unitTypeColor?: string;
  capacity: number;
  areaSqm: number;
  availability: "available" | "limited" | "unavailable";
  hourlyThb: number;
  pricePerMinute: number;
  pricePerMonth?: number;
  pricePerYear?: number;
  pricePerDay?: number;
  depositPricePerDay?: number;
  /** Set only when the unit has a configured hourly rate (not the display fallback). */
  listedBookHourlyThb?: number;
  /** Monthly THB for rent listings (from price per month, or yearly ÷ 12). */
  listedRentMonthlyThb?: number;
  minimumReservationTimeHours: number;
  availableFromTime: string;
  availableToTime: string;
  needApproval: boolean;
  virtualOffice?: boolean;
  virtualOfficeMaxSlots?: number;
  virtualOfficeOccupiedSlots?: number;
  virtualOfficeAvailableSlots?: number;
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

/** Hourly display amount from property unit fields only (no booking rate API). */
function hourlyThbFromUnit(unit: PrtyUnitDto): number {
  if (unit.pricePerMinute != null && unit.pricePerMinute > 0) {
    return Math.max(80, Math.round(unit.pricePerMinute * 60));
  }
  return 200;
}

function mapSpace(
  unit: PrtyUnitDto,
  floor: PrtyFloorDto | undefined,
  building: PrtyBuildingDto | undefined,
  project: PrtyProjectDto | undefined,
  city: PrtyCityDto | undefined,
  unitType: PrtyUnitTypeDto | undefined,
): ExploreSpace | null {
  const id = unit.id != null ? String(unit.id) : "";
  if (!id) return null;
  if (unit.status != null && unit.status !== "AVAILABLE") return null;
  const bookable = unit.bookable === true;
  const rentable = unit.rentable === true;
  const usageKind: ExploreSpace["usageKind"] =
    rentable && !bookable ? "rent" : "book";
  const isVirtualOffice = unit.virtualOffice === true;
  const virtualAvailable = unit.virtualOfficeAvailableSlots;
  const canOperate =
    (bookable || rentable) &&
    unit.reservable !== false &&
    (!isVirtualOffice || virtualAvailable == null || virtualAvailable > 0);
  const availability: ExploreSpace["availability"] = !canOperate
    ? "unavailable"
    : isVirtualOffice && virtualAvailable != null && virtualAvailable <= 5
      ? "limited"
      : "available";

  const floorLabel =
    unit.floorDisplayName?.trim() ||
    floor?.displayName?.trim() ||
    (floor?.floorNumber != null ? `Floor ${floor.floorNumber}` : "Floor");
  const hourlyThb = hourlyThbFromUnit(unit);
  const listedBookHourlyThb =
    unit.pricePerMinute != null && unit.pricePerMinute > 0
      ? exploreListedHourlyThb(unit.pricePerMinute)
      : undefined;
  const listedRentMonthlyThb =
    unit.pricePerMonth != null && unit.pricePerMonth > 0
      ? unit.pricePerMonth
      : unit.pricePerYear != null && unit.pricePerYear > 0
        ? Math.round((unit.pricePerYear / 12) * 100) / 100
        : undefined;
  const pricePerMinute =
    unit.pricePerMinute != null &&
    Number.isFinite(unit.pricePerMinute) &&
    unit.pricePerMinute > 0
      ? unit.pricePerMinute
      : Math.max(0, hourlyThb / 60);
  const minimumReservationTimeHoursRaw =
    unit.minimumReservationTimeHours ?? 1;
  const minimumReservationTimeHours =
    Number.isFinite(minimumReservationTimeHoursRaw) &&
    minimumReservationTimeHoursRaw > 0
      ? minimumReservationTimeHoursRaw
      : 1;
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
    usageKind,
    bookable,
    rentable,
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
    pricePerMonth:
      unit.pricePerMonth != null && unit.pricePerMonth > 0
        ? unit.pricePerMonth
        : undefined,
    pricePerYear:
      unit.pricePerYear != null && unit.pricePerYear > 0
        ? unit.pricePerYear
        : undefined,
    pricePerDay:
      unit.pricePerDay != null && unit.pricePerDay > 0 ? unit.pricePerDay : undefined,
    depositPricePerDay:
      unit.depositPricePerDay != null && unit.depositPricePerDay > 0
        ? unit.depositPricePerDay
        : undefined,
    listedBookHourlyThb,
    listedRentMonthlyThb,
    minimumReservationTimeHours,
    availableFromTime: unit.availableFromTime ?? "09:00:00",
    availableToTime: unit.availableToTime ?? "18:00:00",
    needApproval: unit.needApproval ?? false,
    virtualOffice: isVirtualOffice || undefined,
    virtualOfficeMaxSlots:
      unit.virtualOfficeMaxSlots != null && unit.virtualOfficeMaxSlots > 0
        ? unit.virtualOfficeMaxSlots
        : undefined,
    virtualOfficeOccupiedSlots: unit.virtualOfficeOccupiedSlots ?? undefined,
    virtualOfficeAvailableSlots: virtualAvailable ?? undefined,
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
  const [units, { floors, buildings, projects, cities }, unitTypes] =
    await Promise.all([
      prtyUnitService.getAll(),
      loadCustomerExploreCatalogRelations(),
      prtyUnitTypeService.getAll(),
    ]);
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
      return mapSpace(u, floor, building, project, city, ut);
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
  return mapSpace(unit, floor, building, project, city, unitType) ?? undefined;
}

export type ExploreHydrationContext = {
  floorById: Map<number, PrtyFloorDto>;
  buildingById: Map<number, PrtyBuildingDto>;
  projectById: Map<number, PrtyProjectDto>;
  cityById: Map<number, PrtyCityDto>;
  unitTypeById: Map<number, PrtyUnitTypeDto>;
};

export function buildExploreHydrationContext(
  floors: PrtyFloorDto[],
  buildings: PrtyBuildingDto[],
  projects: PrtyProjectDto[],
  cities: PrtyCityDto[],
  unitTypes: PrtyUnitTypeDto[],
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
      return mapSpace(u, floor, building, project, city, ut);
    })
    .filter((x): x is ExploreSpace => x != null);
}

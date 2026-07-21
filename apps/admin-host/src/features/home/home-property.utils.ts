import type {
  BuildingStatusDto,
  FloorStatusDto,
  PrtyBuildingDto,
  PrtyBuildingUpdateRequest,
  PrtyFloorDto,
  PrtyFloorUpdateRequest,
  PrtyProjectDto,
  PrtyProjectUpdateRequest,
  PrtyUnitDto,
  PrtyUnitUpdateRequest,
  ProjectStatusDto,
  UnitStatusDto,
} from "@property-management/shared/types/prty-api.types";

export const PROJECT_STATUSES: ProjectStatusDto[] = [
  "ACTIVE",
  "MAINTENANCE",
  "CLOSED",
];

export const BUILDING_STATUSES: BuildingStatusDto[] = ["ACTIVE", "CLOSED"];

export const FLOOR_STATUSES: FloorStatusDto[] = [
  "ACTIVE",
  "RESTRICTED",
  "CLOSED",
];

export const UNIT_STATUSES: UnitStatusDto[] = [
  "AVAILABLE",
  "ON_HOLD",
  "OCCUPIED",
  "MAINTENANCE",
  "DISABLED",
];

export function projectToUpdateBody(
  project: PrtyProjectDto,
  status: ProjectStatusDto,
): PrtyProjectUpdateRequest | null {
  if (project.cityId == null || !project.name?.trim() || !project.timezone?.trim()) {
    return null;
  }
  return {
    cityId: project.cityId,
    name: project.name.trim(),
    timezone: project.timezone.trim(),
    status,
  };
}

export function buildingToUpdateBody(
  building: PrtyBuildingDto,
  status: BuildingStatusDto,
): PrtyBuildingUpdateRequest | null {
  if (
    building.projectId == null ||
    !building.code?.trim() ||
    !building.name?.trim()
  ) {
    return null;
  }
  return {
    projectId: building.projectId,
    code: building.code.trim(),
    name: building.name.trim(),
    addressLine1: building.addressLine1,
    addressLine2: building.addressLine2,
    totalAreaSqm: building.totalAreaSqm,
    status,
  };
}

export function floorToUpdateBody(
  floor: PrtyFloorDto,
  status: FloorStatusDto,
): PrtyFloorUpdateRequest | null {
  if (
    floor.buildingId == null ||
    floor.floorNumber == null ||
    !floor.displayName?.trim()
  ) {
    return null;
  }
  return {
    buildingId: floor.buildingId,
    floorNumber: floor.floorNumber,
    displayName: floor.displayName.trim(),
    layout: floor.layout,
    totalAreaSqm: floor.totalAreaSqm,
    width: floor.width,
    length: floor.length,
    status,
  };
}

export function unitToUpdateBody(
  unit: PrtyUnitDto,
  status: UnitStatusDto,
): PrtyUnitUpdateRequest | null {
  if (
    unit.floorId == null ||
    unit.unitTypeId == null ||
    unit.unitTypeId <= 0 ||
    !unit.code?.trim() ||
    !unit.name?.trim()
  ) {
    return null;
  }
  return {
    floorId: unit.floorId,
    unitTypeId: unit.unitTypeId,
    code: unit.code.trim(),
    name: unit.name.trim(),
    layout: unit.layout,
    capacity: unit.capacity,
    totalAreaSqm: unit.totalAreaSqm,
    pricePerMinute: unit.pricePerMinute,
    promoPrice: unit.promoPrice ?? null,
    minimumReservationTimeHours: unit.minimumReservationTimeHours,
    availableFromTime: unit.availableFromTime,
    availableToTime: unit.availableToTime,
    reservable: false,
    bookable: unit.bookable ?? false,
    rentable: unit.rentable ?? false,
    virtualOffice: unit.virtualOffice ?? false,
    virtualOfficeMaxSlots: unit.virtualOfficeMaxSlots ?? null,
    needApproval: unit.needApproval ?? true,
    facility: unit.facility ?? false,
    status,
  };
}

export function projectDetailPath(projectId: number): string {
  return `/properties/${projectId}`;
}

export function buildingDetailPath(
  projectId: number,
  buildingId: number,
): string {
  return `/properties/${projectId}/buildings/${buildingId}`;
}

export function floorDetailPath(
  projectId: number,
  buildingId: number,
  floorId: number,
): string {
  return `/properties/${projectId}/buildings/${buildingId}/floors/${floorId}`;
}

export function floorPlanPath(
  projectId: number,
  buildingId: number,
  floorId: number,
): string {
  return `${floorDetailPath(projectId, buildingId, floorId)}?tab=floor-plan`;
}

export function unitDetailPath(
  projectId: number,
  buildingId: number,
  floorId: number,
  unitId: number,
): string {
  return `/properties/${projectId}/buildings/${buildingId}/floors/${floorId}/units/${unitId}`;
}

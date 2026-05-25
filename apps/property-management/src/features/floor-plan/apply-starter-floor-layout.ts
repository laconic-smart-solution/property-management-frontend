import { parseFloorLayoutJson } from "./layout-json";
import {
  generateAiFloorLayout,
  type AiLayoutUnitInput,
  type GenerateAiFloorLayoutOptions,
} from "./generate-ai-floor-layout";
import type {
  PrtyFloorDto,
  PrtyFloorUpdateRequest,
  PrtyUnitDto,
  PrtyUnitTypeDto,
  PrtyUnitUpdateRequest,
  UnitStatusDto,
} from "@property-management/shared/types/prty-api.types";
import type { UnitStatus } from "./floor-plan.types";

export function floorNeedsStarterLayout(floor: PrtyFloorDto): boolean {
  const parsed = parseFloorLayoutJson(floor.layout);
  return !parsed?.blocks?.length;
}

export function prtyUnitToAiLayoutInput(unit: PrtyUnitDto): AiLayoutUnitInput | null {
  if (unit.unitTypeId == null || unit.unitTypeId <= 0) return null;
  if (!unit.code?.trim() || !unit.name?.trim()) return null;
  return {
    unitId: unit.id,
    code: unit.code.trim(),
    name: unit.name.trim(),
    unitTypeId: unit.unitTypeId,
    capacity: unit.capacity ?? 1,
    pricePerMinute: unit.pricePerMinute,
    pricePerMonth: unit.pricePerMonth ?? undefined,
    pricePerYear: unit.pricePerYear ?? undefined,
    depositPricePerDay: unit.depositPricePerDay ?? undefined,
    bookable: unit.bookable ?? false,
    rentable: unit.rentable ?? false,
    needApproval: unit.needApproval ?? true,
    facility: unit.facility ?? false,
    status: (unit.status ?? "AVAILABLE") as UnitStatus,
  };
}

export function buildUnitUpdateBodyWithLayoutPatch(
  unit: PrtyUnitDto,
  patch: { layout: string; totalAreaSqm: number },
): PrtyUnitUpdateRequest {
  const unitTypeId = unit.unitTypeId;
  if (unitTypeId == null || unitTypeId <= 0 || unit.floorId == null) {
    throw new Error(`Unit ${unit.id ?? "?"} is missing floor or type.`);
  }
  return {
    floorId: unit.floorId,
    unitTypeId,
    code: unit.code ?? "",
    name: unit.name ?? "",
    layout: patch.layout,
    capacity: unit.capacity,
    totalAreaSqm: patch.totalAreaSqm,
    pricePerMinute: unit.pricePerMinute,
    promoPrice: unit.promoPrice ?? null,
    pricePerMonth: unit.pricePerMonth ?? null,
    pricePerYear: unit.pricePerYear ?? null,
    depositPricePerDay: unit.depositPricePerDay ?? null,
    minimumReservationTimeHours: unit.minimumReservationTimeHours,
    availableFromTime: unit.availableFromTime,
    availableToTime: unit.availableToTime,
    reservable: false,
    bookable: unit.bookable ?? false,
    rentable: unit.rentable ?? false,
    needApproval: unit.needApproval ?? true,
    facility: unit.facility ?? false,
    status: (unit.status ?? "AVAILABLE") as UnitStatusDto,
  };
}

export type ApplyStarterFloorLayoutArgs = {
  floor: PrtyFloorDto;
  units: PrtyUnitDto[];
  unitTypes: PrtyUnitTypeDto[];
  options?: GenerateAiFloorLayoutOptions;
  updateFloor: (id: number, body: PrtyFloorUpdateRequest) => Promise<unknown>;
  updateUnit: (id: number, body: PrtyUnitUpdateRequest) => Promise<unknown>;
};

export async function applyStarterFloorLayout({
  floor,
  units,
  unitTypes,
  options,
  updateFloor,
  updateUnit,
}: ApplyStarterFloorLayoutArgs): Promise<number> {
  if (floor.id == null) {
    throw new Error("Floor id is required.");
  }
  if (floor.buildingId == null) {
    throw new Error("Floor building id is required.");
  }

  const floorUnits = units
    .filter((u) => u.floorId === floor.id && u.id != null)
    .sort((a, b) => (a.code ?? "").localeCompare(b.code ?? ""));

  const inputs: AiLayoutUnitInput[] = [];
  for (const unit of floorUnits) {
    const input = prtyUnitToAiLayoutInput(unit);
    if (input) inputs.push(input);
  }

  if (inputs.length === 0) {
    throw new Error("No units with code, name, and type to place on this floor.");
  }

  const seed =
    options?.seed ?? `floor-${floor.id}-${floor.floorNumber ?? 0}-${Date.now()}`;
  const generated = generateAiFloorLayout(inputs, unitTypes, {
    shuffle: options?.shuffle ?? true,
    seed,
  });

  await updateFloor(floor.id, {
    buildingId: floor.buildingId,
    floorNumber: floor.floorNumber ?? 0,
    displayName: floor.displayName ?? "",
    status: floor.status ?? "ACTIVE",
    layout: generated.layout,
    width: generated.width,
    length: generated.length,
    totalAreaSqm: generated.totalAreaSqm,
  });

  let updatedUnits = 0;
  for (let i = 0; i < floorUnits.length; i += 1) {
    const unit = floorUnits[i]!;
    const patch = generated.units[i];
    if (unit.id == null || !patch) continue;
    await updateUnit(unit.id, buildUnitUpdateBodyWithLayoutPatch(unit, patch));
    updatedUnits += 1;
  }

  return updatedUnits;
}

export async function applyStarterFloorLayoutsForBuilding(args: {
  floors: PrtyFloorDto[];
  units: PrtyUnitDto[];
  unitTypes: PrtyUnitTypeDto[];
  options?: GenerateAiFloorLayoutOptions;
  updateFloor: ApplyStarterFloorLayoutArgs["updateFloor"];
  updateUnit: ApplyStarterFloorLayoutArgs["updateUnit"];
}): Promise<{ floorsUpdated: number; unitsUpdated: number }> {
  let floorsUpdated = 0;
  let unitsUpdated = 0;

  const sortedFloors = [...args.floors].sort(
    (a, b) => (a.floorNumber ?? 0) - (b.floorNumber ?? 0),
  );

  for (const floor of sortedFloors) {
    if (!floorNeedsStarterLayout(floor)) continue;
    const hasUnits = args.units.some((u) => u.floorId === floor.id);
    if (!hasUnits) continue;

    const count = await applyStarterFloorLayout({
      floor,
      units: args.units,
      unitTypes: args.unitTypes,
      options: {
        ...args.options,
        seed: args.options?.seed ?? `building-${floor.buildingId}-floor-${floor.id}`,
      },
      updateFloor: args.updateFloor,
      updateUnit: args.updateUnit,
    });
    floorsUpdated += 1;
    unitsUpdated += count;
  }

  return { floorsUpdated, unitsUpdated };
}

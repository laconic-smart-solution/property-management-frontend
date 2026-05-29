import { RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES } from "@repo/rental-contract";
import type {
  PrtyBuildingDetailDto,
  PrtyFloorDetailDto,
  PrtyProjectDetailDto,
  PrtyUnitDetailDto,
} from "@rental-service/shared/api/lily-prty-api";
import {
  getPrtyBuildingById,
  getPrtyFloorById,
  getPrtyProjectById,
  getPrtyUnitById,
} from "@rental-service/shared/api/lily-prty-api";

function normalizeEntityType(entityType: string | null | undefined): string {
  return (entityType ?? "").trim().toUpperCase();
}

export function isKnownRentalContractEntityType(
  entityType: string | null | undefined,
): boolean {
  const t = normalizeEntityType(entityType);
  if (!t) return false;
  return (RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES as readonly string[]).includes(t);
}

export type RentalContractLinkedEntityDetail =
  | { entityType: "PROJECT"; detail: PrtyProjectDetailDto }
  | { entityType: "BUILDING"; detail: PrtyBuildingDetailDto }
  | { entityType: "FLOOR"; detail: PrtyFloorDetailDto }
  | { entityType: "UNIT"; detail: PrtyUnitDetailDto };

export async function fetchRentalContractLinkedEntityDetail(
  entityType: string | null | undefined,
  entityId: number,
): Promise<RentalContractLinkedEntityDetail> {
  const t = normalizeEntityType(entityType);
  switch (t) {
    case "PROJECT":
      return { entityType: "PROJECT", detail: await getPrtyProjectById(entityId) };
    case "BUILDING":
      return { entityType: "BUILDING", detail: await getPrtyBuildingById(entityId) };
    case "FLOOR":
      return { entityType: "FLOOR", detail: await getPrtyFloorById(entityId) };
    case "UNIT":
      return { entityType: "UNIT", detail: await getPrtyUnitById(entityId) };
    default:
      throw new Error(`Unsupported entity type: ${entityType ?? "(empty)"}`);
  }
}

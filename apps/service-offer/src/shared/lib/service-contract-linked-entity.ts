import { SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES } from "@repo/contract";
import {
  getLilyCustomerBookingById,
  type LilyCustomerBookingDetailDto,
} from "@service-offer/shared/api/lily-customer-booking-api";
import type {
  PrtyBuildingDetailDto,
  PrtyFloorDetailDto,
  PrtyProjectDetailDto,
  PrtyUnitDetailDto,
} from "@service-offer/shared/api/lily-prty-api";
import {
  getPrtyBuildingById,
  getPrtyFloorById,
  getPrtyProjectById,
  getPrtyUnitById,
} from "@service-offer/shared/api/lily-prty-api";
import type { LilySvoServiceOfferDetail } from "@service-offer/shared/api/svo-lily-api";
import { svoGetById } from "@service-offer/shared/api/svo-lily-api";

function normalizeEntityType(entityType: string | null | undefined): string {
  return (entityType ?? "").trim().toUpperCase();
}

export function isKnownServiceContractEntityType(
  entityType: string | null | undefined,
): boolean {
  const t = normalizeEntityType(entityType);
  if (!t) return false;
  return (
    (SERVICE_CONTRACT_PROPERTY_ENTITY_TYPES as readonly string[]).includes(t) ||
    t === "CUSTOMER_BOOKING" ||
    t === "SERVICE_OFFER"
  );
}

export type ServiceContractLinkedEntityDetail =
  | { entityType: "PROJECT"; detail: PrtyProjectDetailDto }
  | { entityType: "BUILDING"; detail: PrtyBuildingDetailDto }
  | { entityType: "FLOOR"; detail: PrtyFloorDetailDto }
  | { entityType: "UNIT"; detail: PrtyUnitDetailDto }
  | { entityType: "CUSTOMER_BOOKING"; detail: LilyCustomerBookingDetailDto }
  | { entityType: "SERVICE_OFFER"; detail: LilySvoServiceOfferDetail };

export async function fetchServiceContractLinkedEntityDetail(
  entityType: string | null | undefined,
  entityId: number,
): Promise<ServiceContractLinkedEntityDetail> {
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
    case "CUSTOMER_BOOKING":
      return {
        entityType: "CUSTOMER_BOOKING",
        detail: await getLilyCustomerBookingById(entityId),
      };
    case "SERVICE_OFFER":
      return { entityType: "SERVICE_OFFER", detail: await svoGetById(entityId) };
    default:
      throw new Error(`Unsupported entity type: ${entityType ?? "(empty)"}`);
  }
}

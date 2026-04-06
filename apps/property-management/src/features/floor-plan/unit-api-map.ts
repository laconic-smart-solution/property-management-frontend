import type {
  PrtyUnitCreateRequest,
  PrtyUnitUpdateRequest,
} from "@property-management/shared/types/prty-api.types";
import type { UnitPayload } from "./floor-plan.types";
import { unitPayloadToLayoutJson } from "./layout-json";

export function unitPayloadToCreateRequest(
  floorId: number,
  payload: UnitPayload,
): PrtyUnitCreateRequest {
  const { existing_unit_id: _omit, ...p } = payload;
  return {
    floorId,
    code: p.code,
    name: p.name,
    layout: unitPayloadToLayoutJson(p),
    type: p.type,
    category: p.category,
    capacity: p.capacity,
    totalAreaSqm: p.total_area_sqm,
    reservable: p.is_reservable,
    bookable: p.is_bookable,
    needApproval: p.need_approval,
    status: p.status,
  };
}

export function unitPayloadToUpdateRequest(
  floorId: number,
  payload: UnitPayload,
): PrtyUnitUpdateRequest {
  const { existing_unit_id: _omit, ...p } = payload;
  return {
    floorId,
    code: p.code,
    name: p.name,
    layout: unitPayloadToLayoutJson(p),
    type: p.type,
    category: p.category,
    capacity: p.capacity,
    totalAreaSqm: p.total_area_sqm,
    reservable: p.is_reservable,
    bookable: p.is_bookable,
    needApproval: p.need_approval,
    status: p.status,
  };
}

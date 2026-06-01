import type {
  PrtyUnitCreateRequest,
  PrtyUnitUpdateRequest,
} from "@property-management/shared/types/prty-api.types";
import type { UnitPayload } from "./floor-plan.types";
import { unitPayloadToLayoutJson } from "./layout-json";

function optionalMoneyField(value: number | undefined): number | null | undefined {
  if (value == null || !Number.isFinite(value) || value <= 0) return null;
  return value;
}

export function unitPayloadToCreateRequest(
  floorId: number,
  payload: UnitPayload,
): PrtyUnitCreateRequest {
  const { existing_unit_id: _omit, ...p } = payload;
  const isFacility = p.is_facility === true;
  return {
    floorId,
    unitTypeId: p.unitTypeId,
    code: p.code,
    name: p.name,
    layout: unitPayloadToLayoutJson(p),
    capacity: p.capacity,
    pricePerMinute: p.price_per_minute,
    promoPrice:
      p.promo_price_per_minute != null && p.promo_price_per_minute > 0
        ? p.promo_price_per_minute
        : null,
    pricePerMonth: optionalMoneyField(p.price_per_month),
    pricePerYear: optionalMoneyField(p.price_per_year),
    depositPricePerDay: optionalMoneyField(p.deposit_price_per_day),
    minimumReservationTimeHours: p.minimum_reservation_time_hours,
    availableFromTime: p.available_from_time || undefined,
    availableToTime: p.available_to_time || undefined,
    totalAreaSqm: p.total_area_sqm,
    reservable: false,
    bookable: isFacility ? false : p.bookable,
    rentable: isFacility ? false : p.rentable,
    virtualOffice:
      !isFacility && p.rentable && p.virtual_office ? true : false,
    virtualOfficeMaxSlots:
      !isFacility && p.rentable && p.virtual_office && p.virtual_office_max_slots != null
        ? p.virtual_office_max_slots
        : null,
    needApproval: p.need_approval,
    facility: p.is_facility,
    status: p.status,
  };
}

export function unitPayloadToUpdateRequest(
  floorId: number,
  payload: UnitPayload,
): PrtyUnitUpdateRequest {
  const { existing_unit_id: _omit, ...p } = payload;
  const isFacility = p.is_facility === true;
  return {
    floorId,
    unitTypeId: p.unitTypeId,
    code: p.code,
    name: p.name,
    layout: unitPayloadToLayoutJson(p),
    capacity: p.capacity,
    pricePerMinute: p.price_per_minute,
    promoPrice:
      p.promo_price_per_minute != null && p.promo_price_per_minute > 0
        ? p.promo_price_per_minute
        : null,
    pricePerMonth: optionalMoneyField(p.price_per_month),
    pricePerYear: optionalMoneyField(p.price_per_year),
    depositPricePerDay: optionalMoneyField(p.deposit_price_per_day),
    minimumReservationTimeHours: p.minimum_reservation_time_hours,
    availableFromTime: p.available_from_time || undefined,
    availableToTime: p.available_to_time || undefined,
    totalAreaSqm: p.total_area_sqm,
    reservable: false,
    bookable: isFacility ? false : p.bookable,
    rentable: isFacility ? false : p.rentable,
    virtualOffice:
      !isFacility && p.rentable && p.virtual_office ? true : false,
    virtualOfficeMaxSlots:
      !isFacility && p.rentable && p.virtual_office && p.virtual_office_max_slots != null
        ? p.virtual_office_max_slots
        : null,
    needApproval: p.need_approval,
    facility: p.is_facility,
    status: p.status,
  };
}

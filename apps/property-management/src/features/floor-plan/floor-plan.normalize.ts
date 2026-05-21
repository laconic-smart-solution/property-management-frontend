import { UNIT_TYPE_COLORS } from "./floor-plan.constants";
import type {
  BlockData,
  BlockUnitData,
  LegacyUnitType,
} from "./floor-plan.types";

function toTimeInputValue(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const trimmed = v.trim();
  if (!trimmed) return undefined;
  return trimmed.length >= 5 ? trimmed.slice(0, 5) : trimmed;
}

function coerceBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function coerceBookableRentable(o: Record<string, unknown>): {
  bookable: boolean;
  rentable: boolean;
} {
  if (typeof o.bookable === "boolean" || typeof o.rentable === "boolean") {
    return {
      bookable: coerceBool(o.bookable, false),
      rentable: coerceBool(o.rentable, false),
    };
  }
  const bm = o.booking_mode;
  if (bm === "bookable") return { bookable: true, rentable: false };
  if (bm === "rentable") return { bookable: false, rentable: true };
  if (coerceBool(o.rentable, false)) return { bookable: false, rentable: true };
  if (coerceBool(o.is_bookable, false)) return { bookable: true, rentable: false };
  return { bookable: true, rentable: false };
}

function coerceStatus(v: unknown): BlockUnitData["status"] {
  if (
    v === "AVAILABLE" ||
    v === "ON_HOLD" ||
    v === "OCCUPIED" ||
    v === "MAINTENANCE" ||
    v === "DISABLED"
  )
    return v;
  return "AVAILABLE";
}

function coerceFacility(o: Record<string, unknown>): boolean {
  if (typeof o.is_facility === "boolean") return o.is_facility;
  if (typeof o.facility === "boolean") return o.facility;
  return false;
}

function coerceOptionalMoney(v: unknown): number | undefined {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return undefined;
  return n;
}

/**
 * Normalizes persisted layout `unit_data` (including legacy `type` enum) into {@link BlockUnitData}.
 */
export function normalizeBlockUnitData(raw: unknown): BlockUnitData {
  if (!raw || typeof raw !== "object") {
    return emptyNormalizedUnitData();
  }
  const o = raw as Record<string, unknown>;
  const code = String(o.code ?? "");
  const name = String(o.name ?? "");
  const capacity = Math.max(1, Number(o.capacity) || 1);
  const price_per_minute = Math.max(0, Number(o.price_per_minute) || 0);
  const minimum_reservation_time_hours =
    o.minimum_reservation_time_hours == null ||
    o.minimum_reservation_time_hours === ""
      ? undefined
      : Math.max(0, Number(o.minimum_reservation_time_hours) || 0);
  const available_from_time = toTimeInputValue(
    o.available_from_time ?? (o.availableFromTime as string | undefined),
  );
  const available_to_time = toTimeInputValue(
    o.available_to_time ?? (o.availableToTime as string | undefined),
  );
  const { bookable, rentable } = coerceBookableRentable(o);
  const need_approval = coerceBool(o.need_approval, true);
  const is_facility = coerceFacility(o);
  const status = coerceStatus(o.status);
  const price_per_month = coerceOptionalMoney(
    o.price_per_month ?? o.pricePerMonth,
  );
  const price_per_year = coerceOptionalMoney(o.price_per_year ?? o.pricePerYear);
  const deposit_price_per_day = coerceOptionalMoney(
    o.deposit_price_per_day ?? o.depositPricePerDay,
  );

  const unitTypeIdRaw = o.unitTypeId;
  let unitTypeId: number | null =
    typeof unitTypeIdRaw === "number" && Number.isFinite(unitTypeIdRaw)
      ? unitTypeIdRaw
      : null;

  const unitTypeName =
    typeof o.unitTypeName === "string" ? o.unitTypeName : undefined;
  const unitTypeColor =
    typeof o.unitTypeColor === "string" ? o.unitTypeColor : undefined;

  const legacy = o.type as LegacyUnitType | undefined;
  if (
    unitTypeId == null &&
    legacy &&
    Object.prototype.hasOwnProperty.call(UNIT_TYPE_COLORS, legacy)
  ) {
    const colors = UNIT_TYPE_COLORS[legacy];
    return {
      code,
      name,
      unitTypeId: null,
      unitTypeName: legacy.replaceAll("_", " "),
      unitTypeColor: colors.stroke,
      type: legacy,
      capacity,
      price_per_minute,
      minimum_reservation_time_hours,
      available_from_time,
      available_to_time,
      bookable,
      rentable,
      price_per_month,
      price_per_year,
      deposit_price_per_day,
      is_facility,
      need_approval,
      status,
    };
  }

  return {
    code,
    name,
    unitTypeId,
    unitTypeName,
    unitTypeColor,
    ...(legacy &&
    Object.prototype.hasOwnProperty.call(UNIT_TYPE_COLORS, legacy)
      ? { type: legacy }
      : {}),
    capacity,
    price_per_minute,
    minimum_reservation_time_hours,
    available_from_time: available_from_time ?? "",
    available_to_time: available_to_time ?? "",
    bookable,
    rentable,
    price_per_month,
    price_per_year,
    deposit_price_per_day,
    is_facility,
    need_approval,
    status,
  };
}

function emptyNormalizedUnitData(): BlockUnitData {
  return {
    code: "",
    name: "",
    unitTypeId: null,
    capacity: 1,
    price_per_minute: 0,
    minimum_reservation_time_hours: undefined,
    available_from_time: "",
    available_to_time: "",
    bookable: true,
    rentable: false,
    is_facility: false,
    need_approval: true,
    status: "AVAILABLE",
  };
}

export function normalizeEditorBlocks(blocks: BlockData[]): BlockData[] {
  return blocks.map((b) => ({
    ...b,
    unit_data: b.unit_data ? normalizeBlockUnitData(b.unit_data) : b.unit_data,
  }));
}

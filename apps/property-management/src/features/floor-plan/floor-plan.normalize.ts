import { UNIT_TYPE_COLORS } from "./floor-plan.constants";
import type { BlockData, BlockUnitData, LegacyUnitType } from "./floor-plan.types";

function coerceBool(v: unknown, fallback: boolean): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function coerceStatus(v: unknown): BlockUnitData["status"] {
  if (v === "AVAILABLE" || v === "MAINTENANCE" || v === "DISABLED") return v;
  return "AVAILABLE";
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
  const available_from_time =
    typeof o.available_from_time === "string" ? o.available_from_time : undefined;
  const available_to_time =
    typeof o.available_to_time === "string" ? o.available_to_time : undefined;
  const is_reservable = coerceBool(o.is_reservable, false);
  const is_bookable = coerceBool(o.is_bookable, false);
  const need_approval = coerceBool(o.need_approval, false);
  const status = coerceStatus(o.status);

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
      available_from_time,
      available_to_time,
      is_reservable,
      is_bookable,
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
    is_reservable,
    is_bookable,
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
    available_from_time: "",
    available_to_time: "",
    is_reservable: false,
    is_bookable: false,
    need_approval: false,
    status: "AVAILABLE",
  };
}

export function normalizeEditorBlocks(blocks: BlockData[]): BlockData[] {
  return blocks.map((b) => ({
    ...b,
    unit_data: b.unit_data ? normalizeBlockUnitData(b.unit_data) : b.unit_data,
  }));
}

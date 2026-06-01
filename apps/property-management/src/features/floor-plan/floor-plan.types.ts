/** Pre–unit-type API layouts stored an enum here; kept for migration only. */
export type LegacyUnitType =
  | "HOT_DESK"
  | "DEDICATED_DESK"
  | "MEETING_ROOM"
  | "PRIVATE_OFFICE"
  | "EVENT_SPACE"
  | "PHONE_BOOTH";

export type UnitStatus =
  | "AVAILABLE"
  | "ON_HOLD"
  | "OCCUPIED"
  | "MAINTENANCE"
  | "DISABLED";

/** @deprecated Legacy layout JSON; prefer {@link BlockUnitData.bookable} / {@link BlockUnitData.rentable}. */
export type UnitBookingMode = "bookable" | "rentable";

export interface BlockUnitData {
  code: string;
  name: string;
  /** Server unit type id (required to save a unit). */
  unitTypeId: number | null;
  /** Label from {@link PrtyUnitTypeDto.type}. */
  unitTypeName?: string;
  /** Hex color from {@link PrtyUnitTypeDto.color}. */
  unitTypeColor?: string;
  /** Legacy layouts only; prefer {@link unitTypeId}. */
  type?: LegacyUnitType;
  capacity: number;
  price_per_minute: number;
  /** Promotional rate per minute; optional in UI. */
  promo_price_per_minute?: number;
  minimum_reservation_time_hours?: number;
  available_from_time?: string;
  available_to_time?: string;
  bookable: boolean;
  rentable: boolean;
  virtual_office?: boolean;
  virtual_office_max_slots?: number;
  price_per_month?: number;
  price_per_year?: number;
  deposit_price_per_day?: number;
  /** Maps to API `facility`. */
  is_facility: boolean;
  need_approval: boolean;
  status: UnitStatus;
}

export interface BlockData {
  block_id: string;
  unit_id: string | null;
  pos_x: number;
  pos_y: number;
  width_m: number;
  length_m: number;
  rotation: number;
  color: string;
  unit_data: BlockUnitData | null;
  group_id: string | null;
  parent_block_id: string | null;
  attach_edge: "TOP" | "RIGHT" | "BOTTOM" | "LEFT" | null;
  attach_offset: number | null;
}

export interface LayoutJSON {
  canvas: {
    width_m: number;
    height_m: number;
    grid_size: number;
  };
  blocks: BlockData[];
}

export interface UnitPayload {
  code: string;
  name: string;
  unitTypeId: number;
  capacity: number;
  price_per_minute: number;
  promo_price_per_minute?: number;
  minimum_reservation_time_hours?: number;
  available_from_time?: string;
  available_to_time?: string;
  total_area_sqm: number;
  bookable: boolean;
  rentable: boolean;
  virtual_office?: boolean;
  virtual_office_max_slots?: number;
  price_per_month?: number;
  price_per_year?: number;
  deposit_price_per_day?: number;
  is_facility: boolean;
  need_approval: boolean;
  status: UnitStatus;
  /** When set, the server updates this unit instead of creating a new one. */
  existing_unit_id?: number;
  blocks: {
    block_id: string;
    pos_x: number;
    pos_y: number;
    width_m: number;
    length_m: number;
    rotation: number;
    parent_block_id: string | null;
    attach_edge: string | null;
    attach_offset: number | null;
  }[];
}

export type EditorTool = "select" | "move" | "draw";

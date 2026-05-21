export enum ProjectStatus {
  ACTIVE = "ACTIVE",
  MAINTENANCE = "MAINTENANCE",
  CLOSED = "CLOSED",
}

export enum BuildingStatus {
  ACTIVE = "ACTIVE",
  CLOSED = "CLOSED",
}

export enum FloorStatus {
  ACTIVE = "ACTIVE",
  RESTRICTED = "RESTRICTED",
  CLOSED = "CLOSED",
}

export enum UnitType {
  HOT_DESK = "HOT_DESK",
  DEDICATED_DESK = "DEDICATED_DESK",
  MEETING_ROOM = "MEETING_ROOM",
  PRIVATE_OFFICE = "PRIVATE_OFFICE",
  EVENT_SPACE = "EVENT_SPACE",
  PHONE_BOOTH = "PHONE_BOOTH",
}

export enum UnitStatus {
  AVAILABLE = "AVAILABLE",
  ON_HOLD = "ON_HOLD",
  OCCUPIED = "OCCUPIED",
  MAINTENANCE = "MAINTENANCE",
  DISABLED = "DISABLED",
}

export enum FacilityType {
  GYM = "GYM",
  PARKING = "PARKING",
  POOL = "POOL",
  MEETING_ROOM = "MEETING_ROOM",
}

export interface Country {
  id: string;
  name: string;
}

export interface City {
  id: string;
  country_id: string;
  name: string;
}

export interface Project {
  id: string;
  city_id: string;
  name: string;
  timezone: string;
  status: ProjectStatus;
}

export interface Building {
  id: string;
  project_id: string;
  code: string;
  name: string;
  address_line_1: string;
  address_line_2?: string;
  total_floors: number;
  total_area_sqm: number;
  status: BuildingStatus;
}

export interface Floor {
  id: string;
  building_id: string;
  floor_number: number;
  display_name: string;
  total_area_sqm: number;
  max_occupancy: number;
  status: FloorStatus;
}

export interface Unit {
  id: string;
  floor_id: string;
  code: string;
  name: string;
  type: UnitType;
  capacity: number;
  price_per_minute: number;
  total_area_sqm: number;
  bookable: boolean;
  rentable: boolean;
  /** Facility-style unit area (mirrors API `facility`). */
  is_facility: boolean;
  need_approval: boolean;
  status: UnitStatus;
}

export interface Facility {
  id: string;
  project_id: string;
  name: string;
  type: FacilityType;
}

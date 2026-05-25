export type AvailabilityState =
  | "AVAILABLE"
  | "BOOKED"
  | "OCCUPIED"
  | "MAINTENANCE"
  | "ON_HOLD"
  | "DISABLED";

export type AvailabilityBookingSlotDto = {
  bookingId: number | null;
  bookingReference: string | null;
  customerName: string | null;
  startTime: string | null;
  endTime: string | null;
  status: string | null;
};

export type AvailabilityUnitDto = {
  unitId: number;
  code: string | null;
  name: string | null;
  displayName: string | null;
  unitType: string | null;
  status: string | null;
  availabilityState: AvailabilityState;
  capacity: number | null;
  totalAreaSqm: number | null;
  width: number | null;
  length: number | null;
  pricePerMinute: number | null;
  pricePerMonth: number | null;
  pricePerYear: number | null;
  currencyCode: string | null;
  bookable: boolean | null;
  rentable: boolean | null;
  availableFromTime: string | null;
  availableToTime: string | null;
  bookings: AvailabilityBookingSlotDto[];
};

export type AvailabilityFloorDto = {
  floorId: number;
  floorName: string;
  floorNumber: number | null;
  width: number | null;
  length: number | null;
  totalAreaSqm: number | null;
  totalUnits: number;
  availableUnits: number;
  bookedUnits: number;
  occupiedUnits: number;
  maintenanceUnits: number;
  units: AvailabilityUnitDto[];
};

export type AvailabilityBuildingDto = {
  buildingId: number;
  buildingName: string;
  projectId: number | null;
  projectName: string | null;
  totalFloors: number;
  totalUnits: number;
  availableUnits: number;
  bookedUnits: number;
  occupiedUnits: number;
  maintenanceUnits: number;
  floors: AvailabilityFloorDto[];
};

export type AvailabilityProjectDto = {
  projectId: number;
  projectName: string;
};

export type AvailabilitySummaryDto = {
  totalUnits: number;
  availableUnits: number;
  bookedUnits: number;
  occupiedUnits: number;
  maintenanceUnits: number;
  availabilityRatePercent: number;
  bookedRatePercent: number;
};

export type AvailabilityResponseDto = {
  date: string;
  summary: AvailabilitySummaryDto;
  projects: AvailabilityProjectDto[];
  buildings: AvailabilityBuildingDto[];
};

export type AvailabilityQueryParams = {
  date: string;
  projectId?: number;
  buildingId?: number;
  floorId?: number;
  unitType?: string;
  status?: string;
};

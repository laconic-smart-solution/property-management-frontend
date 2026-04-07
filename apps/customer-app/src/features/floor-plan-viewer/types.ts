import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface UnitAvailability {
  unit_id: string;
  status: "available" | "limited" | "booked" | "maintenance";
  available_slots: TimeSlot[];
  price_per_hour: number;
  amenities: string[];
  images: string[];
  /** When true, confirmation shows pending-approval state */
  need_approval?: boolean;
}

export interface BookingRequest {
  unit_id: string;
  date: string;
  slots: string[];
  total_price: number;
}

export interface FloorPlanViewerProps {
  layout: LayoutJSON;
  availabilityData: UnitAvailability[];
  onBookUnit: (booking: BookingRequest) => void;
  onUnitClick?: (unitId: string) => void;
  /** Shown above the map */
  floorTitle?: string;
  floorSubtitle?: string;
  /** Loading skeleton for map area */
  loading?: boolean;
}

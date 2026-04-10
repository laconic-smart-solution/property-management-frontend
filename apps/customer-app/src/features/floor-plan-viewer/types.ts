import type { LayoutJSON } from "@property-management/features/floor-plan/floor-plan.types";

export interface TimeSlot {
  time: string;
  available: boolean;
}

export interface UnitAvailability {
  /** Map key — matches {@link clusterUnitId} from the floor layout. */
  unit_id: string;
  /** Numeric property unit id; used for explore detail route links. */
  prty_unit_id?: number;
  /** Prty unit `code` for `CustomerBookingSubmitRequest.unitId` (when from API). */
  booking_unit_code?: string;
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
  /** Passed to API `needApproval` when the space requires approval. */
  need_approval?: boolean;
}

export interface FloorPlanViewerProps {
  layout: LayoutJSON;
  availabilityData: UnitAvailability[];
  /** Submit booking; may be async (API). Parent may navigate on success. */
  onBookUnit: (booking: BookingRequest) => void | Promise<void>;
  onUnitClick?: (unitId: string) => void;
  /** Shown above the map */
  floorTitle?: string;
  floorSubtitle?: string;
  /** e.g. project · building (shown in unit sheet) */
  locationLine?: string;
  /** Loading skeleton for map area */
  loading?: boolean;
}

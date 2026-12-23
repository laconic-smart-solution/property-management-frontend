export type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW";

export type ReservationSource = "DIRECT" | "ONLINE" | "AGENT";
export type RateType = "DAILY" | "WEEKLY" | "MONTHLY";
export type RateStatus = "ACTIVE" | "INACTIVE";
export type GuestIdType = "PASSPORT" | "NATIONAL_ID";
export type FacilityReservationStatus = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

export type Reservation = {
  id: string;
  unit_id: string;
  customer_id: string;
  reservation_code: string;
  check_in_date: string;
  check_out_date: string;
  guest_count: number;
  total_amount: number;
  special_requests: string;
  source: ReservationSource;
  created_at: string;
  status: ReservationStatus;
  guest_name: string;
  unit_name: string;
};

export type Rate = {
  id: string;
  unit_id: string;
  unit_name: string;
  rate_name: string;
  rate_type: RateType;
  amount: number;
  effective_from: string;
  effective_to: string;
  status: RateStatus;
};

export type Blackout = {
  id: string;
  unit_id: string;
  unit_name: string;
  start_date: string;
  end_date: string;
  reason: string;
  created_by: string;
};

export type Guest = {
  id: string;
  reservation_id: string;
  first_name: string;
  last_name: string;
  id_type: GuestIdType;
  id_number: string;
  is_primary: boolean;
};

export type FacilityReservation = {
  id: string;
  facility_id: string;
  facility_name: string;
  reserved_by: string;
  reservation_date: string;
  start_time: string;
  end_time: string;
  purpose: string;
  status: FacilityReservationStatus;
};

/** Dashboard KPIs from `GET /reservations/summary`. */
export type ReservationSummary = {
  total_bookings: number;
  pending: number;
  checked_in: number;
  revenue: number;
};

/** Customer site booking (`/my`, submit). */
export type CustomerBookingStatus =
  | "PENDING_APPROVAL"
  | "APPROVED"
  | "CONFIRMED"
  | "CANCELLED"
  | "REJECTED";

export type CustomerBookingAdminActionStatus = "APPROVED" | "REJECTED";

/** Door keypad PIN of a day-pass booking. Guest types `keypad_id`, OK, `pin`, OK. */
export interface WalkInPass {
  status: "ISSUED" | "SKIPPED" | "FAILED";
  keypad_id?: string;
  pin?: string;
  expires_at?: string;
  /** Why there is no PIN. */
  message?: string;
}

export type CustomerBooking = {
  /** Only in the answer of a confirm. Do not keep it in navigation state. */
  walk_in_pass?: WalkInPass;
  /** Set when a cancelled booking's PIN may still open the door. */
  door_pin_warning?: string;
  id: string;
  organization_id?: number;
  booking_reference: string;
  /** Booking service unit identifier (string; may be code or external id). */
  unit_id: string;
  unit_name?: string;
  customer_id?: string;
  /** Property-management unit id when provided by API (`prtyUnitId`); use for explore / images. */
  prty_unit_id?: number;
  customer_name?: string;
  customer_email?: string;
  booking_date: string;
  slots: string[];
  total_price: number;
  currency_code: string;
  status: CustomerBookingStatus;
  need_approval: boolean;
  created_at: string;
  contract_reference?: string;
  tax_invoice_number?: string;
  tax_invoice_id?: number;
  booking_contract_id?: number;
  contract_status?: string;
  /** Staff member who confirmed (checked in) the booking, and when. */
  confirmed_by_name?: string;
  confirmed_at?: string;
};

export type CustomerBookingPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: {
    authServerUserId?: string;
    customerId?: number;
    userId?: number;
    bookingReference?: string;
    unitId?: string;
    prtyUnitId?: number;
    bookingDate?: string;
    currencyCode?: string;
    status?: CustomerBookingStatus;
    needApproval?: boolean;
  };
};

export type CustomerBookingPageResult = {
  data: CustomerBooking[];
  totalCount: number;
  pageNumber: number;
  pageSize: number;
};

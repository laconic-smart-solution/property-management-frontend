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

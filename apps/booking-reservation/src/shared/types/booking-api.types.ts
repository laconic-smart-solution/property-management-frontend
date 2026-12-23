/** OpenAPI-aligned DTOs (`/api/bookings/v1`). */

export type ApiEnvelope<T> = {
  success?: boolean;
  code?: number;
  message?: string;
  data: T;
  meta?: unknown;
};

export type ReservationDto = {
  id: number;
  createdAt?: string;
  unitId?: number;
  customerId?: number;
  reservationCode?: string;
  checkInDate?: string;
  checkOutDate?: string;
  guestCount?: number;
  totalAmount?: number;
  specialRequests?: string;
  source?: string;
  status?: string;
  guestName?: string;
  unitName?: string;
};

export type GuestDto = {
  id: number;
  reservationId?: number;
  firstName?: string;
  lastName?: string;
  idType?: string;
  idNumber?: string;
  isPrimary?: boolean;
};

export type RateDto = {
  id: number;
  unitId?: number;
  unitName?: string;
  rateName?: string;
  rateType?: string;
  amount?: number;
  effectiveFrom?: string;
  effectiveTo?: string;
  status?: string;
};

export type BlackoutDto = {
  id: number;
  unitId?: number;
  unitName?: string;
  startDate?: string;
  endDate?: string;
  reason?: string;
  createdBy?: string;
};

export type FacilityReservationDto = {
  id: number;
  facilityId?: number;
  facilityName?: string;
  reservedByUserId?: number;
  reservedBy?: string;
  reservationDate?: string;
  startTime?: string;
  endTime?: string;
  purpose?: string;
  status?: string;
};

export type ReservationSummaryDto = {
  totalBookings?: number;
  pending?: number;
  checkedIn?: number;
  revenue?: number | string;
};

/** Staff create on behalf of org member (`POST /customer-bookings`). */
export type CustomerBookingAdminCreateRequest = {
  customerUserId: number;
  unitId: string;
  date: string;
  slots: string[];
  totalPrice: number;
  needApproval?: boolean;
  currencyCode?: string;
};

export type CustomerBookingSubmitRequest = {
  unitId: string;
  date: string;
  slots: string[];
  totalPrice: number;
  needApproval?: boolean;
  currencyCode?: string;
};

/** PATCH `/api/bookings/v1/my/{id}` — edit booking date and slots (requires `PMS-Time-Zone` header on client). */
export type CustomerBookingEditRequest = {
  date: string;
  slots: string[];
  /** Sent only on admin PATCH; ignored by backend for customer self-edit. */
  totalPrice?: number;
  currencyCode?: string;
};

/** PATCH `/api/bookings/v1/customer-bookings/{id}/status`. */
export type CustomerBookingStatusUpdateRequest = {
  status:
    | "PENDING_APPROVAL"
    | "APPROVED"
    | "CONFIRMED"
    | "CANCELLED"
    | "REJECTED";
};

export interface WalkInPassDto {
  status: "ISSUED" | "SKIPPED" | "FAILED";
  keypadId?: string | null;
  pin?: string | null;
  expiresAt?: string | null;
  message?: string | null;
}

export type CustomerBookingDto = {
  walkInPass?: WalkInPassDto | null;
  id: number;
  createdAt?: string;
  organizationId?: number;
  bookingReference?: string;
  unitId?: string;
  unitName?: string;
  prtyUnitId?: number;
  customerId?: number;
  customerName?: string;
  customerEmail?: string;
  bookingDate?: string;
  slots?: string[];
  totalPrice?: number;
  currencyCode?: string;
  status?: string;
  needApproval?: boolean;
  bookingContractId?: number;
  propertyBookingId?: number;
  contractReference?: string;
  taxInvoiceNumber?: string;
  taxInvoiceId?: number;
  contractStatus?: string;
};

export type CustomerBookingPageFilterDto = {
  authServerUserId?: string;
  customerId?: number;
  userId?: number;
  bookingReference?: string;
  unitId?: string;
  prtyUnitId?: number;
  bookingDate?: string;
  currencyCode?: string;
  status?: string;
  needApproval?: boolean;
};

export type CustomerBookingPageRequestDto = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: CustomerBookingPageFilterDto;
};

export type CustomerBookingAdminSummaryRequest = {
  filter?: CustomerBookingPageFilterDto;
};

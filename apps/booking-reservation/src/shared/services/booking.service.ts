import axios from "axios";
import { bookingsClient } from "../api/bookings-client";
import type {
  ApiEnvelope,
  BlackoutDto,
  CustomerBookingAdminCreateRequest,
  CustomerBookingAdminSummaryRequest,
  CustomerBookingEditRequest,
  CustomerBookingPageRequestDto,
  CustomerBookingDto,
  CustomerBookingSubmitRequest,
  FacilityReservationDto,
  GuestDto,
  RateDto,
  ReservationDto,
  ReservationSummaryDto,
} from "../types/booking-api.types";
import type {
  Blackout,
  CustomerBooking,
  CustomerBookingPageRequest,
  CustomerBookingPageResult,
  CustomerBookingStatus,
  FacilityReservation,
  FacilityReservationStatus,
  Guest,
  GuestIdType,
  Rate,
  Reservation,
  ReservationSource,
  ReservationStatus,
  ReservationSummary,
} from "../types/booking.types";

const RESERVATION_STATUSES: ReservationStatus[] = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "CHECKED_OUT",
  "CANCELLED",
  "NO_SHOW",
];

const SOURCES: ReservationSource[] = ["DIRECT", "ONLINE", "AGENT"];
const RATE_TYPES = ["DAILY", "WEEKLY", "MONTHLY"] as const;
const RATE_STATUSES = ["ACTIVE", "INACTIVE"] as const;
const GUEST_ID_TYPES: GuestIdType[] = ["PASSPORT", "NATIONAL_ID"];
const FACILITY_STATUSES: FacilityReservationStatus[] = [
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CANCELLED",
];

const CUSTOMER_STATUSES: CustomerBookingStatus[] = [
  "PENDING_APPROVAL",
  "APPROVED",
  "CONFIRMED",
  "CANCELLED",
  "REJECTED",
];

function readNumber(v: unknown): number | undefined {
  if (typeof v !== "number" || Number.isNaN(v)) return undefined;
  return v;
}

function parsePageMeta(metaRaw: unknown): {
  totalElements?: number;
  pageNumber?: number;
  pageSize?: number;
} {
  if (!metaRaw) return {};
  const meta =
    typeof metaRaw === "string"
      ? (() => {
          try {
            return JSON.parse(metaRaw) as Record<string, unknown>;
          } catch {
            return {};
          }
        })()
      : typeof metaRaw === "object"
        ? (metaRaw as Record<string, unknown>)
        : {};
  return {
    totalElements:
      readNumber(meta.totalElements) ?? readNumber(meta.totalCount),
    pageNumber:
      readNumber(meta.pageNumber) ?? readNumber(meta.currentPage),
    pageSize: readNumber(meta.pageSize),
  };
}

function mapCustomerBooking(d: CustomerBookingDto): CustomerBooking {
  const ext = d as CustomerBookingDto & {
    unitName?: string;
    customerName?: string;
    customerEmail?: string;
  };
  const status = CUSTOMER_STATUSES.includes(d.status as CustomerBookingStatus)
    ? (d.status as CustomerBookingStatus)
    : "PENDING_APPROVAL";
  return {
    id: String(d.id),
    booking_reference: d.bookingReference ?? "",
    unit_id: d.unitId ?? "",
    unit_name: ext.unitName ?? undefined,
    customer_id:
      d.customerId != null && Number.isFinite(d.customerId) ? String(d.customerId) : undefined,
    prty_unit_id:
      d.prtyUnitId != null && Number.isFinite(d.prtyUnitId) ? d.prtyUnitId : undefined,
    customer_name: ext.customerName ?? undefined,
    customer_email: ext.customerEmail ?? undefined,
    booking_date: d.bookingDate ?? "",
    slots: d.slots ?? [],
    total_price: d.totalPrice ?? 0,
    currency_code: d.currencyCode ?? "THB",
    status,
    need_approval: Boolean(d.needApproval),
    created_at: d.createdAt ?? "",
  };
}

function parsePositiveInt(raw: string): number | null {
  const n = Number(String(raw).trim());
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return null;
  return n;
}

function mapReservation(d: ReservationDto): Reservation {
  const status = RESERVATION_STATUSES.includes(d.status as ReservationStatus)
    ? (d.status as ReservationStatus)
    : "PENDING";
  const source = SOURCES.includes(d.source as ReservationSource)
    ? (d.source as ReservationSource)
    : "DIRECT";
  return {
    id: String(d.id),
    unit_id: d.unitId != null ? String(d.unitId) : "",
    customer_id: d.customerId != null ? String(d.customerId) : "",
    reservation_code: d.reservationCode ?? "",
    check_in_date: d.checkInDate ?? "",
    check_out_date: d.checkOutDate ?? "",
    guest_count: d.guestCount ?? 0,
    total_amount: d.totalAmount ?? 0,
    special_requests: d.specialRequests ?? "",
    source,
    created_at: d.createdAt ?? "",
    status,
    guest_name: d.guestName ?? "",
    unit_name: d.unitName ?? "",
  };
}

function mapGuest(d: GuestDto): Guest {
  const idType = GUEST_ID_TYPES.includes(d.idType as GuestIdType)
    ? (d.idType as GuestIdType)
    : "PASSPORT";
  return {
    id: String(d.id),
    reservation_id: d.reservationId != null ? String(d.reservationId) : "",
    first_name: d.firstName ?? "",
    last_name: d.lastName ?? "",
    id_type: idType,
    id_number: d.idNumber ?? "",
    is_primary: Boolean(d.isPrimary),
  };
}

function mapRate(d: RateDto): Rate {
  const rate_type = RATE_TYPES.includes(
    d.rateType as (typeof RATE_TYPES)[number],
  )
    ? (d.rateType as Rate["rate_type"])
    : "DAILY";
  const status = RATE_STATUSES.includes(
    d.status as (typeof RATE_STATUSES)[number],
  )
    ? (d.status as Rate["status"])
    : "ACTIVE";
  return {
    id: String(d.id),
    unit_id: d.unitId != null ? String(d.unitId) : "",
    unit_name: d.unitName ?? "",
    rate_name: d.rateName ?? "",
    rate_type,
    amount: d.amount ?? 0,
    effective_from: d.effectiveFrom ?? "",
    effective_to: d.effectiveTo ?? "",
    status,
  };
}

function mapBlackout(d: BlackoutDto): Blackout {
  return {
    id: String(d.id),
    unit_id: d.unitId != null ? String(d.unitId) : "",
    unit_name: d.unitName ?? "",
    start_date: d.startDate ?? "",
    end_date: d.endDate ?? "",
    reason: d.reason ?? "",
    created_by: d.createdBy ?? "",
  };
}

function mapFacility(d: FacilityReservationDto): FacilityReservation {
  const status = FACILITY_STATUSES.includes(
    d.status as FacilityReservationStatus,
  )
    ? (d.status as FacilityReservationStatus)
    : "PENDING";
  return {
    id: String(d.id),
    facility_id: d.facilityId != null ? String(d.facilityId) : "",
    facility_name: d.facilityName ?? "",
    reserved_by: d.reservedBy ?? "",
    reservation_date: d.reservationDate ?? "",
    start_time: d.startTime ?? "",
    end_time: d.endTime ?? "",
    purpose: d.purpose ?? "",
    status,
  };
}

function mapSummary(d: ReservationSummaryDto): ReservationSummary {
  const rev = d.revenue;
  const revenue =
    typeof rev === "number" && Number.isFinite(rev)
      ? rev
      : Number(typeof rev === "string" ? rev : 0);
  return {
    total_bookings: d.totalBookings ?? 0,
    pending: d.pending ?? 0,
    checked_in: d.checkedIn ?? 0,
    revenue: Number.isFinite(revenue) ? revenue : 0,
  };
}

export const bookingService = {
  async getReservationSummary(): Promise<ReservationSummary> {
    const res = await bookingsClient.get<ApiEnvelope<ReservationSummaryDto>>(
      "/reservations/summary",
    );
    return mapSummary(res.data.data ?? {});
  },

  /** Admin customer-booking KPIs (respects search filter; ignores list status). */
  async postCustomerBookingAdminSummary(
    body: CustomerBookingAdminSummaryRequest,
  ): Promise<ReservationSummary> {
    const res = await bookingsClient.post<ApiEnvelope<ReservationSummaryDto>>(
      "/customer-bookings/summary",
      body,
    );
    return mapSummary(res.data.data ?? {});
  },

  async listReservations(params?: {
    q?: string;
    status?: string;
    source?: string;
    tab?: string;
  }): Promise<Reservation[]> {
    const res = await bookingsClient.get<ApiEnvelope<ReservationDto[]>>(
      "/reservations",
      {
        params: {
          q: params?.q,
          status: params?.status,
          source: params?.source,
          tab: params?.tab,
        },
      },
    );
    const list = res.data.data ?? [];
    return list.map(mapReservation);
  },

  async getReservation(id: string): Promise<Reservation | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    try {
      const res = await bookingsClient.get<ApiEnvelope<ReservationDto>>(
        `/my/${numericId}`,
      );
      return mapReservation(res.data.data);
    } catch (e: unknown) {
      if (axios.isAxiosError(e) && e.response?.status === 404) return undefined;
      throw e;
    }
  },

  async updateReservationStatus(
    id: string,
    status: ReservationStatus,
  ): Promise<Reservation | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.patch<ApiEnvelope<ReservationDto>>(
      `/reservations/${numericId}/status`,
      { status },
    );
    return mapReservation(res.data.data);
  },

  async listGuestsByReservation(reservationId: string): Promise<Guest[]> {
    const numericId = parsePositiveInt(reservationId);
    if (numericId == null) return [];
    const res = await bookingsClient.get<ApiEnvelope<GuestDto[]>>(
      `/reservations/${numericId}/guests`,
    );
    const list = res.data.data ?? [];
    return list.map(mapGuest);
  },

  async listRates(params?: {
    q?: string;
    rateType?: string;
    status?: string;
  }): Promise<Rate[]> {
    const res = await bookingsClient.get<ApiEnvelope<RateDto[]>>("/rates", {
      params: {
        q: params?.q,
        rateType: params?.rateType,
        status: params?.status,
      },
    });
    const list = res.data.data ?? [];
    return list.map(mapRate);
  },

  async listBlackouts(params?: { q?: string }): Promise<Blackout[]> {
    const res = await bookingsClient.get<ApiEnvelope<BlackoutDto[]>>(
      "/blackouts",
      {
        params: { q: params?.q },
      },
    );
    const list = res.data.data ?? [];
    return list.map(mapBlackout);
  },

  async listFacilityReservations(params?: {
    q?: string;
  }): Promise<FacilityReservation[]> {
    const res = await bookingsClient.get<ApiEnvelope<FacilityReservationDto[]>>(
      "/facility-reservations",
      { params: { q: params?.q } },
    );
    const list = res.data.data ?? [];
    return list.map(mapFacility);
  },

  async updateFacilityReservationStatus(
    id: string,
    status: FacilityReservationStatus,
  ): Promise<FacilityReservation | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.patch<ApiEnvelope<FacilityReservationDto>>(
      `/facility-reservations/${numericId}/status`,
      { status },
    );
    return mapFacility(res.data.data);
  },

  /** Customer: submit floor-plan slot booking (POST `/api/bookings/v1`). */
  async submitCustomerBooking(
    req: CustomerBookingSubmitRequest,
  ): Promise<CustomerBooking> {
    const res = await bookingsClient.post<ApiEnvelope<CustomerBookingDto>>("", {
      unitId: req.unitId,
      date: req.date,
      slots: req.slots,
      totalPrice: req.totalPrice,
      needApproval: req.needApproval,
      currencyCode: req.currencyCode ?? "THB",
    });
    return mapCustomerBooking(res.data.data);
  },

  /** Customer: list my bookings (GET `/my`). */
  async listMyCustomerBookings(): Promise<CustomerBooking[]> {
    const res =
      await bookingsClient.get<ApiEnvelope<CustomerBookingDto[]>>("/my");
    const list = res.data.data ?? [];
    return list.map(mapCustomerBooking);
  },

  /** Customer: one booking by id (GET `/api/bookings/v1/my/{id}`). */
  async getMyCustomerBookingById(
    id: string,
  ): Promise<CustomerBooking | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.get<ApiEnvelope<CustomerBookingDto>>(
      `/my/${numericId}`,
    );
    const data = res.data.data;
    if (data == null) return undefined;
    return mapCustomerBooking(data);
  },

  /** Customer: edit date and slots (PATCH `/api/bookings/v1/my/{id}`). */
  async updateMyCustomerBooking(
    id: string,
    body: CustomerBookingEditRequest,
  ): Promise<CustomerBooking | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.patch<ApiEnvelope<CustomerBookingDto>>(
      `/my/${numericId}`,
      {
        date: body.date,
        slots: body.slots,
      },
    );
    const data = res.data.data;
    if (data == null) return undefined;
    return mapCustomerBooking(data);
  },

  /** Customer: cancel one booking (PATCH `/api/bookings/v1/my/{id}/cancel`). */
  async cancelMyCustomerBooking(id: string): Promise<CustomerBooking | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.patch<ApiEnvelope<CustomerBookingDto>>(
      `/my/${numericId}/cancel`,
    );
    const data = res.data.data;
    if (data == null) return undefined;
    return mapCustomerBooking(data);
  },

  /** Admin: paginated customer bookings list (POST `/customer-bookings/pageable`). */
  async pageCustomerBookings(
    body: CustomerBookingPageRequest,
  ): Promise<CustomerBookingPageResult> {
    const req: CustomerBookingPageRequestDto = {
      pageNumber: Math.max(1, body.pageNumber),
      pageSize: Math.max(1, body.pageSize),
      sortBy: body.sortBy,
      sortOrder: body.sortOrder,
      filter: body.filter,
    };
    const res = await bookingsClient.post<ApiEnvelope<CustomerBookingDto[]>>(
      "/customer-bookings/pageable",
      req,
    );
    const rows = (res.data.data ?? []).map(mapCustomerBooking);
    const meta = parsePageMeta(res.data.meta);
    const totalCount =
      meta.totalElements ??
      ((meta.pageNumber ?? req.pageNumber) - 1) * (meta.pageSize ?? req.pageSize) + rows.length;
    return {
      data: rows,
      totalCount: Math.max(rows.length, totalCount),
      pageNumber: meta.pageNumber ?? req.pageNumber,
      pageSize: meta.pageSize ?? req.pageSize,
    };
  },

  /** All customer bookings on a calendar day (admin / org-scoped) for slot collision checks. */
  async listCustomerBookingsForDate(isoDate: string): Promise<CustomerBooking[]> {
    const day = isoDate.trim().slice(0, 10);
    if (!day) return [];
    const pageSize = 200;
    const out: CustomerBooking[] = [];
    let pageNum = 1;
    for (;;) {
      const req: CustomerBookingPageRequestDto = {
        pageNumber: pageNum,
        pageSize,
        sortBy: "id",
        sortOrder: "ASC",
        filter: { bookingDate: day },
      };
      const res = await bookingsClient.post<ApiEnvelope<CustomerBookingDto[]>>(
        "/customer-bookings/pageable",
        req,
      );
      const rows = (res.data.data ?? []).map(mapCustomerBooking);
      out.push(...rows);
      if (rows.length < pageSize) break;
      if (pageNum >= 100) break;
      pageNum += 1;
    }
    return out;
  },

  /** Admin: create booking for org member (`POST /customer-bookings`). */
  async createCustomerBookingAdmin(
    body: CustomerBookingAdminCreateRequest,
  ): Promise<CustomerBooking> {
    const res = await bookingsClient.post<ApiEnvelope<CustomerBookingDto>>("/customer-bookings", {
      customerUserId: body.customerUserId,
      unitId: body.unitId,
      date: body.date,
      slots: body.slots,
      totalPrice: body.totalPrice,
      needApproval: body.needApproval,
      currencyCode: body.currencyCode ?? "THB",
    });
    return mapCustomerBooking(res.data.data);
  },

  /** Admin: patch date/slots (`PATCH /customer-bookings/{id}`; `PMS-Time-Zone` on client). */
  async updateCustomerBookingAdmin(
    id: string,
    body: CustomerBookingEditRequest,
  ): Promise<CustomerBooking | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.patch<ApiEnvelope<CustomerBookingDto>>(
      `/customer-bookings/${numericId}`,
      {
        date: body.date,
        slots: body.slots,
        ...(body.totalPrice !== undefined ? { totalPrice: body.totalPrice } : {}),
        ...(body.currencyCode != null && body.currencyCode !== ""
          ? { currencyCode: body.currencyCode }
          : {}),
      },
    );
    const data = res.data.data;
    if (data == null) return undefined;
    return mapCustomerBooking(data);
  },

  /** Admin: one booking detail (`GET /customer-bookings/{id}`). */
  async getCustomerBookingByIdAdmin(id: string): Promise<CustomerBooking | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.get<ApiEnvelope<CustomerBookingDto>>(
      `/customer-bookings/${numericId}`,
    );
    const data = res.data.data;
    if (data == null) return undefined;
    return mapCustomerBooking(data);
  },

  /** PATCH `/customer-bookings/{id}/status` — admin approve/reject; customer cancel (`CANCELLED`). */
  async updateCustomerBookingStatus(
    id: string,
    status: CustomerBookingStatus,
  ): Promise<CustomerBooking | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    const res = await bookingsClient.patch<ApiEnvelope<CustomerBookingDto>>(
      `/customer-bookings/${numericId}/status`,
      { status },
    );
    const data = res.data.data;
    if (data == null) return undefined;
    return mapCustomerBooking(data);
  },
};

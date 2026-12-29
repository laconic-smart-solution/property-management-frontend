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
  WalkInPassDto,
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
  WalkInPass,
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

function mapWalkInPass(d: WalkInPassDto): WalkInPass {
  return {
    status: d.status,
    keypad_id: d.keypadId ?? undefined,
    pin: d.pin ?? undefined,
    expires_at: d.expiresAt ?? undefined,
    message: d.message ?? undefined,
  };
}

/** The backend adds this to its message when a cancelled booking's PIN may still open the door. */
function doorPinWarning(message: string | null | undefined): string | undefined {
  return message?.includes("door PIN") ? message : undefined;
}

function mapCustomerBooking(d: CustomerBookingDto): CustomerBooking {
  const ext = d as CustomerBookingDto & {
    unitName?: string;
    customerName?: string;
    customerEmail?: string;
    confirmedByName?: string;
    confirmedAt?: string;
  };
  const status = CUSTOMER_STATUSES.includes(d.status as CustomerBookingStatus)
    ? (d.status as CustomerBookingStatus)
    : "PENDING_APPROVAL";
  return {
    id: String(d.id),
    organization_id:
      d.organizationId != null && Number.isFinite(d.organizationId) ? d.organizationId : undefined,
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
    contract_reference: d.contractReference ?? undefined,
    tax_invoice_number: d.taxInvoiceNumber ?? undefined,
    tax_invoice_id: d.taxInvoiceId ?? undefined,
    booking_contract_id: d.bookingContractId ?? undefined,
    contract_status: d.contractStatus ?? undefined,
    confirmed_by_name: ext.confirmedByName ?? undefined,
    confirmed_at: ext.confirmedAt ?? undefined,
    walk_in_pass: d.walkInPass ? mapWalkInPass(d.walkInPass) : undefined,
  };
}

function parsePositiveInt(raw: string): number | null {
  const n = Number(String(raw).trim());
  if (!Number.isFinite(n) || n <= 0 || !Number.isInteger(n)) return null;
  return n;
}

function mapCustomerBookingToReservation(b: CustomerBooking): Reservation {
  const statusByCustomer: Record<CustomerBookingStatus, ReservationStatus> = {
    PENDING_APPROVAL: "PENDING",
    APPROVED: "CONFIRMED",
    CONFIRMED: "CONFIRMED",
    CANCELLED: "CANCELLED",
    REJECTED: "CANCELLED",
  };
  return {
    id: b.id,
    unit_id: b.unit_id,
    customer_id: b.customer_id ?? "",
    reservation_code: b.booking_reference || b.id,
    check_in_date: b.booking_date,
    check_out_date: b.booking_date,
    guest_count: 1,
    total_amount: b.total_price,
    special_requests: (b.slots ?? []).join(", "),
    source: "ONLINE",
    created_at: b.created_at,
    status: statusByCustomer[b.status] ?? "PENDING",
    guest_name: b.customer_name ?? "",
    unit_name: b.unit_name ?? "",
  };
}

function filterReservations(
  rows: Reservation[],
  params?: {
    q?: string;
    status?: string;
    source?: string;
    tab?: string;
  },
): Reservation[] {
  const today = new Date().toISOString().slice(0, 10);
  let next = rows;

  switch (params?.tab) {
    case "UPCOMING":
      next = next.filter(
        (r) =>
          r.check_in_date >= today &&
          r.status !== "CANCELLED" &&
          r.status !== "CHECKED_OUT",
      );
      break;
    case "IN_HOUSE":
      next = next.filter((r) => r.status === "CHECKED_IN");
      break;
    case "COMPLETED":
      next = next.filter((r) => r.status === "CHECKED_OUT");
      break;
    case "CANCELLED":
      next = next.filter((r) => r.status === "CANCELLED");
      break;
    default:
      break;
  }

  if (params?.status) {
    next = next.filter((r) => r.status === params.status);
  }
  if (params?.source) {
    next = next.filter((r) => r.source === params.source);
  }
  if (params?.q) {
    const q = params.q.trim().toLowerCase();
    if (q) {
      next = next.filter(
        (r) =>
          r.reservation_code.toLowerCase().includes(q) ||
          r.guest_name.toLowerCase().includes(q) ||
          r.unit_name.toLowerCase().includes(q),
      );
    }
  }

  return next;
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

function isNotFoundError(e: unknown): boolean {
  return axios.isAxiosError(e) && e.response?.status === 404;
}

/**
 * Live gateway may not expose rates / blackouts / facility-reservations yet.
 * Treat missing routes as an empty list so admin UI stays usable.
 */
async function listOrEmptyOn404<T>(request: () => Promise<T[]>): Promise<T[]> {
  try {
    return await request();
  } catch (e: unknown) {
    if (isNotFoundError(e)) return [];
    throw e;
  }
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

  /**
   * Admin reservations list.
   * Live gateway (`/api/v1/bookings`) has no `GET /reservations` — use customer-bookings pageable.
   */
  async listReservations(params?: {
    q?: string;
    status?: string;
    source?: string;
    tab?: string;
  }): Promise<Reservation[]> {
    const req: CustomerBookingPageRequestDto = {
      pageNumber: 1,
      pageSize: 200,
      sortBy: "id",
      sortOrder: "DESC",
      filter: params?.q ? { bookingReference: params.q } : undefined,
    };
    const res = await bookingsClient.post<ApiEnvelope<CustomerBookingDto[]>>(
      "/customer-bookings/pageable",
      req,
    );
    const rows = (res.data.data ?? []).map((d) =>
      mapCustomerBookingToReservation(mapCustomerBooking(d)),
    );
    return filterReservations(rows, params);
  },

  async getReservation(id: string): Promise<Reservation | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    try {
      const res = await bookingsClient.get<ApiEnvelope<CustomerBookingDto>>(
        `/customer-bookings/${numericId}`,
      );
      const data = res.data.data;
      if (data == null) return undefined;
      return mapCustomerBookingToReservation(mapCustomerBooking(data));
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

    const customerStatus: CustomerBookingStatus =
      status === "CANCELLED" || status === "NO_SHOW"
        ? "CANCELLED"
        : status === "PENDING"
          ? "PENDING_APPROVAL"
          : "CONFIRMED";

    const res = await bookingsClient.patch<ApiEnvelope<CustomerBookingDto>>(
      `/customer-bookings/${numericId}/status`,
      { status: customerStatus },
    );
    const data = res.data.data;
    if (data == null) return undefined;
    return mapCustomerBookingToReservation(mapCustomerBooking(data));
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
    return listOrEmptyOn404(async () => {
      const res = await bookingsClient.get<ApiEnvelope<RateDto[]>>("/rates", {
        params: {
          q: params?.q,
          rateType: params?.rateType,
          status: params?.status,
        },
      });
      return (res.data.data ?? []).map(mapRate);
    });
  },

  async listBlackouts(params?: { q?: string }): Promise<Blackout[]> {
    return listOrEmptyOn404(async () => {
      const res = await bookingsClient.get<ApiEnvelope<BlackoutDto[]>>(
        "/blackouts",
        {
          params: { q: params?.q },
        },
      );
      return (res.data.data ?? []).map(mapBlackout);
    });
  },

  async listFacilityReservations(params?: {
    q?: string;
  }): Promise<FacilityReservation[]> {
    return listOrEmptyOn404(async () => {
      const res = await bookingsClient.get<
        ApiEnvelope<FacilityReservationDto[]>
      >("/facility-reservations", { params: { q: params?.q } });
      return (res.data.data ?? []).map(mapFacility);
    });
  },

  async updateFacilityReservationStatus(
    id: string,
    status: FacilityReservationStatus,
  ): Promise<FacilityReservation | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) return undefined;
    try {
      const res = await bookingsClient.patch<
        ApiEnvelope<FacilityReservationDto>
      >(`/facility-reservations/${numericId}/status`, { status });
      return mapFacility(res.data.data);
    } catch (e: unknown) {
      if (isNotFoundError(e)) return undefined;
      throw e;
    }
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

  /**
   * Customer portal: paginated "my" bookings (POST `/my/pageable`).
   * Ownership is enforced server-side from the JWT — do not use the admin pageable here.
   */
  async pageMyCustomerBookings(
    body: CustomerBookingPageRequest,
  ): Promise<CustomerBookingPageResult> {
    const req = {
      pageNumber: Math.max(1, body.pageNumber),
      pageSize: Math.max(1, Math.min(500, body.pageSize)),
      sortBy: body.sortBy ?? "bookingDate",
      sortOrder: body.sortOrder ?? "DESC",
      filter: {
        ...(body.filter?.bookingReference
          ? { bookingReference: body.filter.bookingReference }
          : {}),
        ...(body.filter?.unitId ? { unitId: body.filter.unitId } : {}),
        ...(body.filter?.prtyUnitId != null
          ? { prtyUnitId: body.filter.prtyUnitId }
          : {}),
        ...(body.filter?.bookingDate
          ? { bookingDate: body.filter.bookingDate }
          : {}),
        ...(body.filter?.status ? { status: body.filter.status } : {}),
      },
    };
    const res = await bookingsClient.post<ApiEnvelope<CustomerBookingDto[]>>(
      "/my/pageable",
      req,
    );
    const rows = (res.data.data ?? []).map(mapCustomerBooking);
    const meta = parsePageMeta(res.data.meta);
    const totalCount =
      meta.totalElements ??
      ((meta.pageNumber ?? req.pageNumber) - 1) * (meta.pageSize ?? req.pageSize) +
        rows.length;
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

  /** DELETE `/customer-bookings/{id}` — admin soft delete (409 when an issued/paid invoice exists). */
  /** Resolves to a warning when the door PIN could not be removed. */
  async deleteCustomerBooking(id: string): Promise<string | undefined> {
    const numericId = parsePositiveInt(id);
    if (numericId == null) throw new Error("Invalid booking id");
    const res = await bookingsClient.delete<ApiEnvelope<null>>(`/customer-bookings/${numericId}`);
    return doorPinWarning(res.data?.message);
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
    return {
      ...mapCustomerBooking(data),
      door_pin_warning: doorPinWarning(res.data.message),
    };
  },

  /** POST `/customer-bookings/walkin-pass?ref=` — same PIN when called again; retries after a failure. */
  async issueWalkInPass(bookingReference: string): Promise<WalkInPass> {
    const res = await bookingsClient.post<ApiEnvelope<WalkInPassDto>>(
      "/customer-bookings/walkin-pass",
      null,
      { params: { ref: bookingReference } },
    );
    if (res.data.data == null) throw new Error("No door PIN in the response");
    return mapWalkInPass(res.data.data);
  },
};

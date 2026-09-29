import type { CustomerBooking } from "@repo/booking-reservation";
import type { AvailabilityState } from "@analytics-reporting/shared/types/prty-availability-api.types";
import type { FloorPlanRoom } from "./floor-plan-rooms";
import { daysInMonth, pad2, toIsoDate } from "./room-availability-display.utils";

export type MockContractClause = {
  title: string;
  detail: string;
};

export type MockContractDoc = {
  name: string;
  size: string;
  date: string;
  type: string;
};

export type MockContractData = {
  contractNumber: string;
  title: string;
  type: string;
  status: "ACTIVE" | "PENDING_RENEWAL" | "EXPIRED";
  startDate: string;
  endDate: string;
  termMonths: number;
  daysRemaining: number;
  monthlyRent: number;
  securityDeposit: number;
  depositStatus: string;
  paymentDueDate: string;
  billingFrequency: string;
  paymentMethod: string;
  lessor: {
    name: string;
    signatory: string;
    taxId: string;
    address: string;
  };
  lessee: {
    name: string;
    signatory: string;
    taxId: string;
    address: string;
  };
  clauses: MockContractClause[];
  documents: MockContractDoc[];
};

export type MockUserProfileData = {
  name: string;
  initials: string;
  role: string;
  company: string;
  department: string;
  industry: string;
  email: string;
  phone: string;
  workPhone: string;
  lineId: string;
  idNumber: string;
  memberTier: string;
  memberSince: string;
  totalReservations: number;
  accessCard: {
    cardNumber: string;
    status: string;
    tier: string;
    parkingSlot: string;
  };
  secondaryContact: {
    name: string;
    role: string;
    phone: string;
    email: string;
  };
  activityLog: {
    action: string;
    time: string;
    location: string;
  }[];
};

export type MockInvoiceItem = {
  description: string;
  quantity: string;
  rate: number;
  amount: number;
};

export type MockInvoice = {
  id: string;
  invoiceNumber: string;
  title: string;
  date: string;
  dueDate: string;
  amount: number;
  status: "PAID" | "PENDING" | "HELD_IN_ESCROW";
  paymentMethod: string;
  transactionRef: string;
  items: MockInvoiceItem[];
};

export type MockPaymentData = {
  summary: {
    selectedDateCharges: number;
    totalBilled: number;
    totalPaid: number;
    outstandingBalance: number;
    nextInvoiceDate: string;
    nextInvoiceAmount: number;
    securityDepositHeld: number;
  };
  invoices: MockInvoice[];
  paymentMethods: {
    type: string;
    label: string;
    details: string;
    isDefault: boolean;
  }[];
};

export type MockBookedScenario = {
  isOccupied: boolean;
  isPaymentPending: boolean;
  pendingPaymentInfo?: {
    method: string;
    amount: number;
    timeRemaining: string;
    qrRef: string;
    promptPayId: string;
  };
  bookings: CustomerBooking[];
  selectedDateBookings: CustomerBooking[];
  selectedDateUsers: (MockUserProfileData & {
    bookingId?: string;
    timeSlot?: string;
    totalPrice?: number;
    status?: string;
    bookingRef?: string;
    isPaymentPending?: boolean;
    qrHoldRemaining?: string;
  })[];
  contract: MockContractData;
  user: MockUserProfileData;
  payment: MockPaymentData;
  amenities: string[];
};

export type MockMasterBookingItem = {
  id: string;
  roomCode: string;
  dateIso: string; // "YYYY-MM-DD"
  customerName: string;
  customerEmail: string;
  company: string;
  timeSlot: string;
  totalPrice: number;
  status: "CONFIRMED" | "PENDING_APPROVAL";
  paymentMethodDesc?: string;
  qrHoldRemaining?: string;
};

/* =========================================================================
 * 1. MASTER ROOM DEFINITIONS & STATUS OVERRIDES
 * ========================================================================= */

/** Rooms that are exclusively occupied under long-term commercial lease */
export const MOCK_OCCUPIED_ROOM_CODES = new Set(["23-306"]);

/** Rooms that are under active maintenance (out of service, non-bookable, non-rentable) */
export const MOCK_MAINTENANCE_ROOM_CODES = new Set(["23-303", "23-101"]);

/** Custom specifications for special units */
export const MOCK_ROOM_SPECS: Record<
  string,
  { capacity: number; pricePerMonth: number; unitTypeName: string; bookable: boolean; rentable: boolean }
> = {
  "23-306": {
    capacity: 12,
    pricePerMonth: 45000,
    unitTypeName: "Private Executive Suite",
    bookable: false,
    rentable: true,
  },
  "23-303": {
    capacity: 0,
    pricePerMonth: 35940,
    unitTypeName: "Facility Utility / Maintenance Unit",
    bookable: false,
    rentable: false,
  },
  "23-101": {
    capacity: 0,
    pricePerMonth: 35940,
    unitTypeName: "Facility Utility / Maintenance Unit",
    bookable: false,
    rentable: false,
  },
  "23-M01": {
    capacity: 16,
    pricePerMonth: 42000,
    unitTypeName: "Executive Boardroom",
    bookable: true,
    rentable: true,
  },
  "23-CMA": {
    capacity: 80,
    pricePerMonth: 95000,
    unitTypeName: "Multi-Purpose Event Hall",
    bookable: true,
    rentable: true,
  },
};

/* =========================================================================
 * 2. MASTER SCHEDULED BOOKINGS REGISTRY (SINGLE SOURCE OF TRUTH)
 * ========================================================================= */

export const MOCK_MASTER_BOOKINGS: MockMasterBookingItem[] = [
  // Room 23-304 bookings:
  {
    id: "bk-304-0914",
    roomCode: "23-304",
    dateIso: "2026-09-14",
    customerName: "Michael Chang",
    customerEmail: "m.chang@acmecloud.io",
    company: "Acme Cloud Corp",
    timeSlot: "09:00 - 12:00 (Morning Strategy Sync)",
    totalPrice: 3000,
    status: "CONFIRMED",
  },
  {
    id: "bk-304-0915",
    roomCode: "23-304",
    dateIso: "2026-09-15",
    customerName: "Elena Rostova",
    customerEmail: "elena@gvp.vc",
    company: "Global Venture Partners",
    timeSlot: "13:00 - 17:00 (Q3 Financial Review)",
    totalPrice: 4000,
    status: "CONFIRMED",
  },
  {
    id: "bk-304-0918",
    roomCode: "23-304",
    dateIso: "2026-09-18",
    customerName: "David Miller",
    customerEmail: "david.m@apexinno.com",
    company: "Apex Innovations Co., Ltd.",
    timeSlot: "09:00 - 18:00 (Full-Day Design Sprint)",
    totalPrice: 5500,
    status: "CONFIRMED",
  },
  // 3-Day Continuous Booking (Sarah Jenkins / TechNova Solutions):
  {
    id: "bk-304-0922",
    roomCode: "23-304",
    dateIso: "2026-09-22",
    customerName: "Sarah Jenkins",
    customerEmail: "sarah.jenkins@technova.io",
    company: "TechNova Solutions Co., Ltd.",
    timeSlot: "09:00 - 18:00 (Day 1 of 3: Strategy & Architecture Sprint)",
    totalPrice: 4500,
    status: "CONFIRMED",
  },
  {
    id: "bk-304-0923",
    roomCode: "23-304",
    dateIso: "2026-09-23",
    customerName: "Sarah Jenkins",
    customerEmail: "sarah.jenkins@technova.io",
    company: "TechNova Solutions Co., Ltd.",
    timeSlot: "09:00 - 18:00 (Day 2 of 3: Executive Review & Roadmapping)",
    totalPrice: 4500,
    status: "CONFIRMED",
  },
  {
    id: "bk-304-0924",
    roomCode: "23-304",
    dateIso: "2026-09-24",
    customerName: "Sarah Jenkins",
    customerEmail: "sarah.jenkins@technova.io",
    company: "TechNova Solutions Co., Ltd.",
    timeSlot: "09:00 - 18:00 (Day 3 of 3: Client Demo & Final Wrap-up)",
    totalPrice: 4500,
    status: "CONFIRMED",
  },
  {
    id: "bk-304-0928",
    roomCode: "23-304",
    dateIso: "2026-09-28",
    customerName: "Dr. Siriporn Thanakit",
    customerEmail: "siriporn@nexushealth.org",
    company: "BioHealth Nexus Asia",
    timeSlot: "10:00 - 15:00 (Clinical Board Sync)",
    totalPrice: 3500,
    status: "CONFIRMED",
  },

  // Room 23-M01 (Meeting Room 01) bookings:
  {
    id: "bk-m01-0923",
    roomCode: "23-M01",
    dateIso: "2026-09-23",
    customerName: "Kornkanok S.",
    customerEmail: "kornkanok@venturebridge.asia",
    company: "Venture Bridge Asia",
    timeSlot: "09:00 - 17:00 (Board of Directors Strategy Session)",
    totalPrice: 5000,
    status: "CONFIRMED",
  },
  // Day with 2 Bookings & 2 Separate Users (Sep 25, 2026):
  {
    id: "bk-m01-0925-am",
    roomCode: "23-M01",
    dateIso: "2026-09-25",
    customerName: "Kornkanok S.",
    customerEmail: "kornkanok@venturebridge.asia",
    company: "Venture Bridge Asia",
    timeSlot: "09:00 - 13:00 (Morning VC Pitch & Partner Sync)",
    totalPrice: 3200,
    status: "CONFIRMED",
  },
  {
    id: "bk-m01-0925-pm",
    roomCode: "23-M01",
    dateIso: "2026-09-25",
    customerName: "Alexander Wright",
    customerEmail: "a.wright@solaris-capital.com",
    company: "Solaris Capital Partners",
    timeSlot: "18:30 - 21:30 (Evening Investor Briefing)",
    totalPrice: 2800,
    status: "PENDING_APPROVAL",
    qrHoldRemaining: "11m 45s",
  },
];

/* =========================================================================
 * 3. QUERY HELPERS USED BY FLOOR PLAN & DRAWER
 * ========================================================================= */

export function isMockOccupiedRoom(codeOrName?: string | null): boolean {
  if (!codeOrName) return false;
  return MOCK_OCCUPIED_ROOM_CODES.has(codeOrName) || codeOrName.includes("23-306");
}

export function isMockMaintenanceRoom(codeOrName?: string | null): boolean {
  if (!codeOrName) return false;
  return (
    MOCK_MAINTENANCE_ROOM_CODES.has(codeOrName) ||
    codeOrName.includes("23-303") ||
    codeOrName.includes("23-101")
  );
}

export function getMockRoomStatus(
  code?: string | null,
  name?: string | null,
  dateIso?: string,
  apiStatus?: AvailabilityState,
): AvailabilityState {
  if (apiStatus === "MAINTENANCE") return "MAINTENANCE";
  const key = code || name || "";
  if (isMockOccupiedRoom(key)) return "OCCUPIED";
  if (isMockMaintenanceRoom(key)) return "MAINTENANCE";
  if (dateIso) {
    const hasBooking = MOCK_MASTER_BOOKINGS.some(
      (b) => (b.roomCode === key || key.includes(b.roomCode)) && b.dateIso === dateIso,
    );
    if (hasBooking) return "BOOKED";
  }
  return apiStatus || "AVAILABLE";
}

export function getMockScheduledDatesForFloor(): Set<string> {
  const set = new Set<string>();
  for (const b of MOCK_MASTER_BOOKINGS) {
    set.add(b.dateIso);
  }
  return set;
}

export function getMockBookedDatesForRoom(codeOrName?: string | null): Set<string> {
  const set = new Set<string>();
  if (!codeOrName) return set;
  for (const b of MOCK_MASTER_BOOKINGS) {
    if (b.roomCode === codeOrName || codeOrName.includes(b.roomCode)) {
      set.add(b.dateIso);
    }
  }
  return set;
}

export function getMockBookingsForRoomAndMonth(
  codeOrName: string,
  year: number,
  month: number,
): MockMasterBookingItem[] {
  const prefix = `${year}-${pad2(month + 1)}-`;
  return MOCK_MASTER_BOOKINGS.filter(
    (b) => (b.roomCode === codeOrName || codeOrName.includes(b.roomCode)) && b.dateIso.startsWith(prefix),
  );
}

/* =========================================================================
 * 4. DRAWER SCENARIO BUILDER (CONNECTED DIRECTLY TO MASTER REGISTRY)
 * ========================================================================= */

export function getMockBookedRoomScenario(
  unit: FloorPlanRoom | null,
  year: number,
  month: number,
  selectedDay: number,
): MockBookedScenario {
  const roomCode = unit?.code || "23-304";
  const roomName = unit?.name || unit?.code || "Office Unit";
  const unitId = unit?.unitId ?? 304;

  const isOccupied = isMockOccupiedRoom(roomCode) || unit?.status === "OCCUPIED";
  const isMaintenance = isMockMaintenanceRoom(roomCode) || unit?.status === "MAINTENANCE";

  const monthlyRent = unit?.pricePerMonth ?? (isOccupied ? 45000 : 35940);
  const depositAmount = monthlyRent * 2;
  const selectedIso = toIsoDate(year, month, selectedDay);

  const bookings: CustomerBooking[] = [];

  if (isOccupied) {
    // For OCCUPIED rooms: continuous dedicated corporate tenancy across all days of month
    const totalDays = daysInMonth(year, month);
    for (let day = 1; day <= totalDays; day += 1) {
      const dayIso = toIsoDate(year, month, day);
      bookings.push({
        id: `mock-occ-${unitId}-${day}`,
        booking_reference: `LEASE-${year}${pad2(month + 1)}-${roomCode}`,
        unit_id: String(unitId),
        unit_name: roomName,
        customer_id: "CORP-8801",
        prty_unit_id: unitId,
        customer_name: "Sarah Jenkins",
        customer_email: "sarah.jenkins@technova.io",
        booking_date: `${dayIso}T08:00:00Z`,
        slots: ["00:00 - 23:59 (Full-Day Dedicated Tenancy)"],
        total_price: monthlyRent,
        currency_code: "THB",
        status: "CONFIRMED",
        need_approval: false,
        created_at: `${year}-01-01T00:00:00Z`,
      });
    }
  } else if (isMaintenance) {
    // Under MAINTENANCE: room is strictly non-bookable and non-rentable; 0 bookings scheduled
  } else {
    // Load scheduled bookings from master registry for this room and month
    const monthItems = getMockBookingsForRoomAndMonth(roomCode, year, month);
    for (const item of monthItems) {
      bookings.push({
        id: `mock-${item.id}`,
        booking_reference: `BK-${item.dateIso.replace(/-/g, "")}-${item.roomCode.replace("23-", "")}`,
        unit_id: String(unitId),
        unit_name: roomName,
        customer_id: `CUST-${item.id.toUpperCase()}`,
        prty_unit_id: unitId,
        customer_name: item.customerName,
        customer_email: item.customerEmail,
        booking_date: `${item.dateIso}T09:00:00Z`,
        slots: [item.timeSlot],
        total_price: item.totalPrice,
        currency_code: "THB",
        status: item.status,
        need_approval: item.status === "PENDING_APPROVAL",
        created_at: `${item.dateIso}T08:00:00Z`,
      });
    }
  }

  // Filter bookings for the selected date
  const selectedDateBookings = bookings.filter(
    (b) => b.booking_date.slice(0, 10) === selectedIso,
  );

  const selectedDateTotalFee = selectedDateBookings.reduce(
    (sum, b) => sum + (b.total_price || 0),
    0,
  );

  const isPaymentPending = selectedDateBookings.some(
    (b) => b.status === "PENDING_APPROVAL",
  );

  const primaryDayBooking = selectedDateBookings[0];
  let user: MockUserProfileData;

  if (isOccupied) {
    user = {
      name: "Sarah Jenkins",
      initials: "SJ",
      role: "Managing Director & Primary Tenant",
      company: "TechNova Solutions Co., Ltd.",
      department: "Executive Management",
      industry: "Enterprise Software & Cloud Infrastructure",
      email: "sarah.jenkins@technova.io",
      phone: "+66 89 123 4567",
      workPhone: "+66 2 987 6543 ext. 101",
      lineId: "@sarah_technova",
      idNumber: "Passport / National ID: ***-***-9281 (Verified)",
      memberTier: "Anchor Corporate Tenant (Tier 1)",
      memberSince: "January 2024 · 2.5+ Years Active",
      totalReservations: 56,
      accessCard: {
        cardNumber: "AC-99401 to AC-99412 (12 Badges)",
        status: "Active · 24/7 Dedicated Suite Access",
        tier: "Executive Master Suite Pass",
        parkingSlot: "Zone B · Bays #24, #25, #26 (3 Spots)",
      },
      secondaryContact: {
        name: "David Jenkins",
        role: "Operations Director",
        phone: "+66 81 765 4321",
        email: "david.jenkins@technova.io",
      },
      activityLog: [
        {
          action: "Keycard door access logged (12 personnel active today)",
          time: `Today at 08:42 AM`,
          location: `${roomCode} Entrance`,
        },
        {
          action: "Monthly lease invoice auto-cleared via SCB Direct Debit",
          time: `Sep 01, ${year} at 09:15 AM`,
          location: "Automated Bank Clearing",
        },
      ],
    };
  } else if (isMaintenance) {
    user = {
      name: "Somchai Prasert",
      initials: "SP",
      role: "Lead Facility Engineer & Site Operations",
      company: "Lily Facility & Maintenance Ops",
      department: "Building Engineering & MEP Services",
      industry: "Property Asset & Facilities Management",
      email: "somchai.p@lily-facilities.com",
      phone: "+66 84 555 1290",
      workPhone: "+66 2 987 6543 ext. 900",
      lineId: "@lily_facility_desk",
      idNumber: "Staff ID: ENG-9941 (Facility Lead)",
      memberTier: "Engineering Service Authority",
      memberSince: "Operations Team",
      totalReservations: 0,
      accessCard: {
        cardNumber: "TECH-MAINT-04 (Master Service Key)",
        status: "Active (Maintenance Master Pass)",
        tier: "Facility Engineering Pass",
        parkingSlot: "Service Loading Bay 02",
      },
      secondaryContact: {
        name: "Siam HVAC Engineering Dispatch",
        role: "External Mechanical Contractor",
        phone: "+66 2 777 8899",
        email: "service@siam-hvac.co.th",
      },
      activityLog: [
        {
          action: "Phase 3 VAV actuator torque inspection initiated",
          time: `Today at 09:30 AM`,
          location: `${roomCode} Ceiling Plenum`,
        },
        {
          action: "IAQ particulate baseline calibrated (ASHRAE 62.1)",
          time: `Yesterday at 04:15 PM`,
          location: `${roomCode} Air Return Ducts`,
        },
      ],
    };
  } else if (primaryDayBooking) {
    const rawName = primaryDayBooking.customer_name || "Guest Booker";
    const initials = rawName
      .split(" ")
      .map((p) => p[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

    const mockItem = MOCK_MASTER_BOOKINGS.find(
      (b) =>
        (b.roomCode === roomCode || roomCode.includes(b.roomCode)) &&
        b.dateIso === selectedIso,
    );

    const company = mockItem?.company || "Corporate Client";

    user = {
      name: rawName,
      initials: initials || "GB",
      role: isPaymentPending ? "Prospective Booker (PromptPay Pending)" : "Verified Booker",
      company,
      department: "Corporate Bookings",
      industry: "Corporate & Enterprise",
      email: primaryDayBooking.customer_email || "contact@example.com",
      phone: "+66 89 123 4567",
      workPhone: "+66 2 987 6543",
      lineId: `@${rawName.toLowerCase().replace(/\s+/g, "_")}`,
      idNumber: "ID Verified · Digital Check-in",
      memberTier: "Corporate Member",
      memberSince: "Registered Booker",
      totalReservations: 12,
      accessCard: {
        cardNumber: `QR-PASS-${selectedIso.replace(/-/g, "")}`,
        status: isPaymentPending ? "Inactive · Pending Payment" : "Active · Digital QR Pass",
        tier: "Day Pass Access",
        parkingSlot: "Visitor Parking Bay",
      },
      secondaryContact: {
        name: "Executive Assistant",
        role: "Booking Coordinator",
        phone: "+66 81 222 3344",
        email: "coordinator@example.com",
      },
      activityLog: [
        {
          action: isPaymentPending
            ? "PromptPay QR code generated (Awaiting scan)"
            : "Room reservation confirmed & paid in full",
          time: `Today at 08:30 AM`,
          location: `${roomCode}`,
        },
      ],
    };
  } else {
    user = {
      name: "Facility Concierge",
      initials: "FC",
      role: "Property Management & Bookings Desk",
      company: "Lily Property Asset Co., Ltd.",
      department: "Guest Relations & Concierge",
      industry: "Hospitality & Workspace Operations",
      email: "concierge@lilyproperties.com",
      phone: "+66 2 987 6543",
      workPhone: "+66 2 987 6543 ext. 0",
      lineId: "@lily_concierge",
      idNumber: "Desk: Floor 23 Service Hub",
      memberTier: "Building Operations",
      memberSince: "Always Available",
      totalReservations: 0,
      accessCard: {
        cardNumber: "ROOM-OPEN-PASS",
        status: "Space Vacant & Ready",
        tier: "Instant Booking",
        parkingSlot: "Visitor Access Available",
      },
      secondaryContact: {
        name: "Facility Manager on Duty",
        role: "Duty Manager",
        phone: "+66 84 111 2233",
        email: "duty.manager@lilyproperties.com",
      },
      activityLog: [
        {
          action: "Daily room inspection & sanitization complete",
          time: `Today at 08:00 AM`,
          location: `${roomCode}`,
        },
      ],
    };
  }

  const selectedDateUsers: (MockUserProfileData & {
    bookingId?: string;
    timeSlot?: string;
    totalPrice?: number;
    status?: string;
    bookingRef?: string;
    isPaymentPending?: boolean;
    qrHoldRemaining?: string;
  })[] = [];

  if (isOccupied || isMaintenance) {
    selectedDateUsers.push(user);
  } else if (selectedDateBookings.length > 0) {
    for (const b of selectedDateBookings) {
      const rawName = b.customer_name || "Guest Booker";
      const initials = rawName
        .split(" ")
        .map((p) => p[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();

      const mockItem = MOCK_MASTER_BOOKINGS.find(
        (m) =>
          (m.roomCode === roomCode || roomCode.includes(m.roomCode)) &&
          m.dateIso === selectedIso &&
          (m.customerName === b.customer_name || m.id === b.id.replace("mock-", "")),
      );

      const company = mockItem?.company || "Corporate Client";
      const isPending = b.status === "PENDING_APPROVAL";

      selectedDateUsers.push({
        name: rawName,
        initials: initials || "GB",
        role: isPending ? "Prospective Booker (PromptPay Pending)" : "Verified Booker",
        company,
        department: "Corporate Bookings",
        industry: "Corporate & Enterprise",
        email: b.customer_email || "contact@example.com",
        phone: rawName.includes("Kornkanok") ? "+66 81 999 8811" : "+66 89 123 4567",
        workPhone: "+66 2 987 6543",
        lineId: `@${rawName.toLowerCase().replace(/\s+/g, "_")}`,
        idNumber: "ID Verified · Digital Check-in",
        memberTier: "Corporate Member",
        memberSince: "Registered Booker",
        totalReservations: 12,
        accessCard: {
          cardNumber: `QR-PASS-${selectedIso.replace(/-/g, "")}-${b.id.slice(-2)}`,
          status: isPending ? "Inactive · Pending Payment" : "Active · Digital QR Pass",
          tier: "Day Pass Access",
          parkingSlot: "Visitor Parking Bay",
        },
        secondaryContact: {
          name: "Executive Assistant",
          role: "Booking Coordinator",
          phone: "+66 81 222 3344",
          email: "coordinator@example.com",
        },
        activityLog: [
          {
            action: isPending
              ? "PromptPay QR code generated (Awaiting scan)"
              : "Room reservation confirmed & paid in full",
            time: `Today at 08:30 AM`,
            location: `${roomCode}`,
          },
        ],
        bookingId: b.id,
        timeSlot: b.slots?.[0] || "Scheduled Day Slot",
        totalPrice: b.total_price,
        status: b.status,
        bookingRef: b.booking_reference,
        isPaymentPending: isPending,
        qrHoldRemaining: mockItem?.qrHoldRemaining,
      });
    }
  }

  const contract: MockContractData = {
    contractNumber: isMaintenance ? "WO-2026-0941" : `CTR-${year}-08842`,
    title: isMaintenance
      ? `Facility Maintenance & HVAC Overhaul Work Order`
      : isOccupied
        ? `Commercial Suite & Long-Term Facilities Lease Agreement`
        : `Commercial Space Master Service & Tenancy Framework`,
    type: isMaintenance
      ? `Preventive & Corrective Maintenance Service Protocol`
      : isOccupied
        ? `Fixed-Term Corporate Dedicated Suite Lease`
        : `Flexible Corporate Rental & Booking Agreement`,
    status: "ACTIVE",
    startDate: isMaintenance ? `${year}-09-20` : `${year}-01-01`,
    endDate: isMaintenance ? `${year}-09-30` : isOccupied ? `${year + 1}-12-31` : `${year}-12-31`,
    termMonths: isMaintenance ? 1 : isOccupied ? 24 : 12,
    daysRemaining: isMaintenance ? 7 : isOccupied ? 464 : 99,
    monthlyRent: isMaintenance ? 0 : monthlyRent,
    securityDeposit: isMaintenance ? 0 : depositAmount,
    depositStatus: isMaintenance ? "Not Applicable (Under Maintenance)" : `Held in Escrow (SCB Corporate Trust Account)`,
    paymentDueDate: isMaintenance ? "N/A (Facility OpEx)" : `1st of every month (Net 5)`,
    billingFrequency: isMaintenance ? "Facility Operational Expense (OpEx)" : `Monthly in Advance via Direct Debit`,
    paymentMethod: isMaintenance ? "Internal Work Order Allocation" : `SCB Automated Corporate Direct Debit`,
    lessor: {
      name: `Lily Property Asset Co., Ltd.`,
      signatory: `Somchai Prasert (Senior Asset Director)`,
      taxId: `0105558192019`,
      address: `88 Sukhumvit Road, Khlong Toei, Bangkok 10110`,
    },
    lessee: isMaintenance
      ? {
          name: `Lily Facility & Maintenance Ops`,
          signatory: `Somchai Prasert (Lead Engineer)`,
          taxId: `0105558192019`,
          address: `Engineering Annex, 88 Sukhumvit Road, Bangkok`,
        }
      : {
          name: isOccupied ? `TechNova Solutions Co., Ltd.` : (user.company || `Corporate Client`),
          signatory: user.name || `Primary Signatory`,
          taxId: `0105562981044`,
          address: `Unit 1204, Tech Tower, Pathum Wan, Bangkok 10330`,
        },
    clauses: isMaintenance
      ? [
          {
            title: "Room Out-of-Service Isolation",
            detail: "Premises are cordoned and locked from commercial occupancy, guest booking, or rental transactions during active maintenance.",
          },
          {
            title: "HVAC & Mechanical Overhaul Protocol",
            detail: "Complete disassembly, ultrasonic cleaning of chilled water coils, motor bearing lubrication, and variable air volume damper replacement.",
          },
          {
            title: "Indoor Air Quality & Sanitization Standards",
            detail: "Post-maintenance HEPA particulate scrubbing and ASHRAE 62.1 air-exchange recertification required prior to release into available inventory.",
          },
          {
            title: "Electrical Safety & Fire Damper Recertification",
            detail: "Mandatory NFPA 90A thermal link inspection and full sub-panel load balancing sign-off by certified electrical engineer.",
          },
        ]
      : isOccupied
        ? [
            {
              title: "Dedicated 24/7 Suite Access",
              detail: "Unrestricted round-the-clock facility access for all 12 authorized employee badges with biometric turnstile entry and RFID elevator dispatch.",
            },
            {
              title: "Core Utilities & HVAC Operations",
              detail: "Dedicated synchronous 1 Gbps optical fiber LAN, municipal water, and primary HVAC (08:00–20:00 Mon–Sat) with digital after-hours override controls.",
            },
            {
              title: "Sub-metered Power Consumption",
              detail: "Unit digital smart meter recording on the 28th of every month, billed at standard government PEA tariff plus 10% transformer/facility fee.",
            },
            {
              title: "Reserved Parking Bay Allocation",
              detail: "3 dedicated reserved underground parking bays in Zone B (#24, #25, #26) equipped with RFID and automatic license-plate recognition (ALPR).",
            },
            {
              title: "Priority Tier-1 Maintenance SLA",
              detail: "Guaranteed 2-hour on-site dispatch SLA by dedicated engineering facility team for critical power, plumbing, or HVAC outages.",
            },
            {
              title: "Renewal Option & Indexation",
              detail: "Lessee holds a 24-month renewal option exercisable with 90 days prior written notice, subject to a maximum 3% annual rent adjustment cap.",
            },
          ]
        : [
            {
              title: "Included Core Utilities",
              detail: "Dedicated 1 Gbps synchronous optical fiber, municipal water supply, and central HVAC (08:00–20:00 Monday to Saturday).",
            },
            {
              title: "Sub-metered Electricity",
              detail: "Dedicated unit digital sub-meter recorded on the 28th of each month and billed at government PEA tariff + 10% facility surcharge.",
            },
            {
              title: "Maintenance & SLA Service",
              detail: "Tier-1 24/7 facility engineering support with 4-hour on-site dispatch SLA for critical building electrical and HVAC components.",
            },
            {
              title: "Parking Allocation",
              detail: "Complimentary reserved underground parking bays in Zone B with RFID license-plate recognition.",
            },
            {
              title: "Renewal & Termination Notice",
              detail: "Requires 60 calendar days prior written notice before contract expiry for automatic renewable option at predetermined rate cap.",
            },
          ],
    documents: isMaintenance
      ? [
          {
            name: `Work_Order_WO_2026_0941_HVAC_Overhaul.pdf`,
            size: "1.4 MB",
            date: `Sep 20, ${year}`,
            type: "PDF",
          },
          {
            name: `Air_Quality_Baseline_Sensor_Report.pdf`,
            size: "780 KB",
            date: `Sep 21, ${year}`,
            type: "PDF",
          },
          {
            name: `Mechanical_Contractor_Safety_Permit.pdf`,
            size: "450 KB",
            date: `Sep 20, ${year}`,
            type: "PDF",
          },
        ]
      : [
          {
            name: `Master_Office_Lease_Agreement_${roomCode}_${year}.pdf`,
            size: "3.2 MB",
            date: `Jan 01, ${year}`,
            type: "PDF",
          },
          {
            name: `Tenancy_Deposit_Escrow_Receipt_SCB.pdf`,
            size: "520 KB",
            date: `Jan 02, ${year}`,
            type: "PDF",
          },
          {
            name: `Premises_Handover_Inspection_Protocol.pdf`,
            size: "2.1 MB",
            date: `Jan 03, ${year}`,
            type: "PDF",
          },
        ],
  };

  const payment: MockPaymentData = {
    summary: {
      selectedDateCharges: selectedDateTotalFee,
      totalBilled: isOccupied ? monthlyRent * 9 : selectedDateTotalFee,
      totalPaid: isOccupied
        ? monthlyRent * 9
        : isPaymentPending
          ? 0
          : selectedDateTotalFee,
      outstandingBalance: isPaymentPending ? selectedDateTotalFee : 0,
      nextInvoiceDate: `${year}-${pad2(month + 1)}-01`,
      nextInvoiceAmount: monthlyRent,
      securityDepositHeld: isMaintenance ? 0 : depositAmount,
    },
    invoices: [],
    paymentMethods: [],
  };

  const amenities = isMaintenance
    ? [
        "HVAC Duct Servicing & Coils Replacement",
        "Indoor Air Quality (IAQ) HEPA Scrubbing",
        "Electrical Safety & Sub-meter Recertification",
        "Acoustic Wall Panel & Seal Inspection",
        "Deep Sanitization & Anti-Bacterial Treatment",
        "Smart Thermostat & Sensor Calibration",
      ]
    : isOccupied
      ? [
          "12 Ergonomic Herman Miller Workstations",
          "Dedicated 1 Gbps Fiber LAN + WiFi 6",
          "Private Enclosed Executive Office",
          "Dedicated Climate Zone (24/7 Override)",
          "Biometric & RFID Keycard Access",
          "Private Soundproof Phone Booth",
          "Daily Janitorial & Trash Collection",
          "3 Reserved Underground Parking Bays",
        ]
      : [
          "High-Speed Fiber WiFi (1 Gbps)",
          "4K UHD Smart Display (75-inch)",
          "Integrated Video Conferencing Audio",
          "Magnetic Glass Whiteboard",
          "Ergonomic Task Chairs (Herman Miller)",
          "Individual Smart Climate Control",
          "RFID Keycard & Digital Lock",
          "Complimentary Espresso & Tea Bar",
        ];

  return {
    isOccupied,
    isPaymentPending,
    pendingPaymentInfo: isPaymentPending
      ? {
          method: "Thai PromptPay QR (Scan to Pay)",
          amount: selectedDateTotalFee,
          timeRemaining: "11m 45s",
          qrRef: "TH-PROMPTPAY-QR-98214",
          promptPayId: "0105558192019 (Lily Property Asset Co., Ltd.)",
        }
      : undefined,
    bookings,
    selectedDateBookings,
    selectedDateUsers,
    contract,
    user,
    payment,
    amenities,
  };
}

export type StatCardData = { value: string | number; tone?: "bad" | "warn"; format?: "currency" | "count" };
export type BarChartData = { values: number[]; labels: string[] };
export type LabelValueSeries = { label: string; value: number };
export type BookingVolumeSeries = LabelValueSeries;
export type BookingVolumeData = { series: BookingVolumeSeries[] };
export type BookingVolumePeriod = "weekly" | "monthly" | "yearly";
// Full THB integers, no decimals — matches the real dashboard's
// WorkspaceChartPoint convention (workspace-api.types.ts:23,32-35).
export type RevenueTrendData = { series: LabelValueSeries[] };
export type DonutSlice = { label: string; pct: number; color?: string };
export type GaugeData = { value: number };
export type RankedItem = { label: string; pct: number };
export type TableGroup = { label: string; rows: string[][] };
export type TableData = { columns: string[]; groups: TableGroup[] };
// Mirrors the real Reservation status/source enums (booking-reservation's
// booking.types.ts) as display labels: PENDING, CONFIRMED, CHECKED_IN,
// CHECKED_OUT, CANCELLED, NO_SHOW, and source DIRECT | ONLINE | AGENT.
export type ReservationStatus = "Confirmed" | "Pending" | "Checked In" | "Checked Out" | "Cancelled" | "No Show";
export type BookingSource = "Direct" | "Online" | "Agent";
export type BookingRow = {
  code: string;
  guest: string;
  unit: string;
  checkIn: string;
  checkOut: string;
  status: ReservationStatus;
  source: BookingSource;
};
export type BookingTableData = { today: BookingRow[]; upcoming: BookingRow[] };
// Simplified display set over the real tax-invoice status enum (DRAFT,
// PENDING, RECORDED, ISSUED, PAYMENT_PENDING, PAID, OVERDUE, CANCELLED,
// REFUNDED, FAILED — lily-tax-invoice-api.ts:160-171), matching the same
// simplification the real /dashboard invoice-status chart already uses.
export type InvoiceStatus = "Paid" | "Due Soon" | "Pending" | "Overdue";
export type InvoiceStatusSlice = { status: InvoiceStatus; count: number; amount: number; color: string };
export type InvoiceStatusData = { slices: InvoiceStatusSlice[] };
export type InvoiceRow = {
  code: string;
  customer: string;
  amount: number;
  issued: string;
  due: string;
  status: InvoiceStatus;
};
export type InvoiceTableData = { invoices: InvoiceRow[] };
// Same calendar shape/conventions as "booking.calendar" and
// "contracts.calendar" — a date -> events map — but for invoice due dates,
// reusing the same InvoiceStatus categories as InvoiceTable/InvoiceStatusDonut.
export type BillingCalendarEvent = { date: number; code: string; customer: string; amount: number; status: InvoiceStatus };
export type BillingCalendarData = { year?: number; month?: number; events: BillingCalendarEvent[] };
// Renewal rate broken down by the same contract-type categories used by
// "contracts.byType" (Rental/Service/Other), plus a prior-period rate for
// the trend badge — no dedicated renewal-status enum exists yet anywhere
// in the codebase, so this stays in the vocabulary the catalog already has.
export type RenewalRateByType = { type: string; rate: number };
export type RenewalRateData = {
  rate: number;
  priorRate: number;
  renewed: number;
  dueForRenewal: number;
  byType: RenewalRateByType[];
};
// No dedicated general-contract status enum exists in contract-agreement
// yet (only a narrower HoldingDepositAgreementStatus) — this stays in the
// vocabulary the catalog's own StatCards already established (Active,
// Pending Signature, Expiring Soon), plus Expired/Cancelled to round out a
// realistic table. Type reuses "contracts.byType"'s Rental/Service/Other.
export type ContractStatus = "Active" | "Pending Signature" | "Expiring Soon" | "Expired" | "Cancelled";
export type ContractType = "Rental" | "Service" | "Other";
export type ContractRow = {
  code: string;
  customer: string;
  type: ContractType;
  start: string;
  end: string;
  status: ContractStatus;
};
export type ContractTableData = { contracts: ContractRow[] };
// Same calendar shape/conventions as "booking.calendar" (CalendarWidget) —
// month/year nav, a date -> events map — but for contract lifecycle
// milestones instead of check-in/out.
export type ContractCalendarEventType = "Signing" | "Expiry" | "Renewal";
export type ContractCalendarEvent = { date: number; code: string; customer: string; eventType: ContractCalendarEventType };
export type ContractCalendarData = { year?: number; month?: number; events: ContractCalendarEvent[] };
// Rental contracts have no backend status field either — real code derives
// a client-side lifecycle from start/end dates instead (rentalService's
// rental-contract-lifecycle.ts): Upcoming/Active/Expiring soon/Expired.
// Billing cycle mirrors RentalContractBillingCycle (packages/rental-contract
// types.ts): MONTHLY/QUARTERLY/SEMI_ANNUALLY/ANNUALLY.
export type RentalContractStatus = "Upcoming" | "Active" | "Expiring Soon" | "Expired";
export type RentalBillingCycle = "Monthly" | "Quarterly" | "Semi-Annually" | "Annually";
export type RentalContractRow = {
  code: string;
  customer: string;
  unit: string;
  start: string;
  end: string;
  rent: number;
  billingCycle: RentalBillingCycle;
  status: RentalContractStatus;
};
export type RentalContractTableData = { contracts: RentalContractRow[] };
// Mirrors the real SvoServiceStatus enum (service-offer's svo-api.types.ts:55)
// exactly — ACTIVE/INACTIVE, matching the catalog's existing StatCards.
export type ServiceOfferStatus = "Active" | "Inactive";
export type ServiceOfferStatusSlice = { status: ServiceOfferStatus; count: number; color: string };
export type ServiceOfferStatusData = { slices: ServiceOfferStatusSlice[] };
// Billing cycle mirrors SvoBillingCycle (svo-api.types.ts:4-10): ONE_TIME/
// MONTHLY/QUARTERLY/SEMI_ANNUALLY/ANNUAL/CUSTOM.
export type ServiceOfferBillingCycle = "One-time" | "Monthly" | "Quarterly" | "Semi-Annually" | "Annual" | "Custom";
export type ServiceOfferRow = {
  code: string;
  name: string;
  price: number;
  billingCycle: ServiceOfferBillingCycle;
  status: ServiceOfferStatus;
};
export type ServiceOfferTableData = { offers: ServiceOfferRow[] };
export type SignupTrendData = { series: LabelValueSeries[] };
// Roles have no fixed enum in the codebase (assigned dynamically via RBAC —
// role-and-permission's RoleSummaryDto.name is a free string), so this
// keeps the Tenant/Customer/Staff categories the catalog already used.
export type PeopleRole = "Tenant" | "Customer" | "Staff";
export type RoleSplitSlice = { role: PeopleRole; count: number; color: string };
export type RoleSplitData = { slices: RoleSplitSlice[] };
// Mirrors the real CustomerStatusDto enum (tenant-management's
// tnnt-api.types.ts:12): ACTIVE | INACTIVE | BLACKLISTED.
export type PersonStatus = "Active" | "Inactive" | "Blacklisted";
export type PersonRow = {
  name: string;
  email: string;
  role: PeopleRole;
  status: PersonStatus;
  joined: string;
};
export type PeopleTableData = { people: PersonRow[] };
// Bundles the metrics the real /dashboard Overview page's customer filter
// (WorkspaceCustomerFilter) already scopes — bookings, contracts, invoices,
// revenue — behind one embedded customer picker, so a single placed widget
// covers what's otherwise scattered across several separate cards. Mirrors
// the real mock's per-customer scaling (dashboard.mock.ts:24-30) rather
// than a real backend filter, same as everything else in this builder.
export type CustomerSnapshotFormat = "count" | "currency";
export type CustomerSnapshotItem = {
  key: string;
  label: string;
  baseValue: number;
  format?: CustomerSnapshotFormat;
  tone?: "bad" | "warn";
};
export type CustomerSnapshotData = {
  customers: { id: string; name: string }[];
  items: CustomerSnapshotItem[];
};
// No dedicated maintenance-request status/priority enum exists in
// maintenance-service's types either — reuses the vocabulary the catalog's
// own StatCards already established (openRequests/overdueRequests/
// completedThisWeek) plus the Priority column the old table already had.
export type MaintenancePriority = "High" | "Medium" | "Low";
export type MaintenanceStatus = "Open" | "In Progress" | "Overdue" | "Completed";
export type MaintenanceRow = {
  code: string;
  unit: string;
  issue: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
};
export type MaintenanceTableData = { requests: MaintenanceRow[] };
export type MaintenanceRequestTrendData = { series: LabelValueSeries[] };
// Occupancy rate broken down by building — reuses the same building names
// already established by "property.tree" (Riverside Residences, Lotus
// Towers) instead of inventing new ones.
export type OccupancyByBuilding = { building: string; rate: number };
export type OccupancyRateData = {
  rate: number;
  priorRate: number;
  occupied: number;
  total: number;
  byBuilding: OccupancyByBuilding[];
};
export type OccupancyTrendData = { series: LabelValueSeries[] };
export type UnitStatus = "Occupied" | "Vacant" | "Maintenance";
export type UnitStatusSlice = { status: UnitStatus; count: number; color: string };
export type UnitStatusData = { slices: UnitStatusSlice[] };
export type ListItem = { title: string; subtitle: string };
export type ListData = { items: ListItem[] };
export type CalendarBookingRole = "Check-in" | "Check-out" | "In-house" | "BOOKING" | "RENTAL" | "Booking" | "Rental";
export type CalendarBooking = { date: number; guest: string; room: string; role: CalendarBookingRole; time?: string };
export type CalendarData = { year?: number; month?: number; bookings: CalendarBooking[] };
// `null` marks a building/floor combination that doesn't exist — reuses the
// same building/floor names as "property.tree" (PropertyHierarchyTable)
// instead of generic "Bldg A/B/C" placeholders, so the two widgets agree
// on the same hierarchy: Riverside Residences has Buildings A (2 floors)
// and B (1 floor), Lotus Towers has Building A (1 floor).
export type HeatmapData = { rows: string[]; cols: string[]; values: (number | null)[][] };
// Mirrors the real "Overall Property Navigator" page's row shape
// (apps/property-management/src/pages/PropertyHierarchyPage.tsx: one flat
// row per Project/Building/Floor/Unit combination, rendered as a
// rowSpan-merged spreadsheet table) rather than a generic indented tree —
// same hierarchy, same table structure, just a smaller sample.
export type PropertyHierarchyRow = { project: string; building: string; floor: string; unit: string };
export type PropertyHierarchyData = { rows: PropertyHierarchyRow[] };
export type AlertSeverity = "info" | "warn" | "bad";
export type AlertItem = { severity: AlertSeverity; message: string; time: string };
export type AlertData = { items: AlertItem[] };
export type QuickAction = { label: string };
export type QuickActionsData = { actions: QuickAction[] };
export type RoomAvailabilityWidgetData = Record<string, never>;

export type WidgetData =
  | StatCardData
  | BarChartData
  | BookingVolumeData
  | RevenueTrendData
  | DonutSlice[]
  | GaugeData
  | RankedItem[]
  | TableData
  | BookingTableData
  | InvoiceStatusData
  | InvoiceTableData
  | BillingCalendarData
  | RenewalRateData
  | ContractTableData
  | ContractCalendarData
  | RentalContractTableData
  | ServiceOfferStatusData
  | ServiceOfferTableData
  | SignupTrendData
  | RoleSplitData
  | PeopleTableData
  | CustomerSnapshotData
  | MaintenanceTableData
  | MaintenanceRequestTrendData
  | OccupancyRateData
  | OccupancyTrendData
  | UnitStatusData
  | ListData
  | CalendarData
  | HeatmapData
  | PropertyHierarchyData
  | AlertData
  | QuickActionsData
  | RoomAvailabilityWidgetData;

// Per-period series for the Booking Volume widget's date-range filter
// (weekly/monthly/yearly) — "custom" is synthesized client-side from the
// picked date range instead, since there's no fixed bucket shape for an
// arbitrary range. Mirrors the real /dashboard "Booking volume" chart's
// { label, value } series shape (workspace-api.types.ts:32-47), which will
// back this once wired to GET /api/v1/dashboard/charts (with `from`/`to`
// query params selecting the bucket size server-side).
export const BOOKING_VOLUME_BY_PERIOD: Record<BookingVolumePeriod, BookingVolumeSeries[]> = {
  weekly: [
    { label: "Mon", value: 3 },
    { label: "Tue", value: 5 },
    { label: "Wed", value: 4 },
    { label: "Thu", value: 7 },
    { label: "Fri", value: 6 },
    { label: "Sat", value: 9 },
    { label: "Sun", value: 5 },
  ],
  monthly: [
    { label: "Wk 1", value: 28 },
    { label: "Wk 2", value: 34 },
    { label: "Wk 3", value: 22 },
    { label: "Wk 4", value: 31 },
  ],
  yearly: [
    { label: "Jan", value: 96 },
    { label: "Feb", value: 88 },
    { label: "Mar", value: 112 },
    { label: "Apr", value: 104 },
    { label: "May", value: 121 },
    { label: "Jun", value: 138 },
    { label: "Jul", value: 156 },
    { label: "Aug", value: 149 },
    { label: "Sep", value: 118 },
    { label: "Oct", value: 102 },
    { label: "Nov", value: 95 },
    { label: "Dec", value: 132 },
  ],
};

// Per-period series for the Revenue Trend widget's date-range filter — same
// shape/reasoning as BOOKING_VOLUME_BY_PERIOD above, just THB amounts
// instead of counts. "yearly" ends at Sep matching the "billing.revenue"
// StatCard (฿1.24M) below.
export const REVENUE_TREND_BY_PERIOD: Record<BookingVolumePeriod, LabelValueSeries[]> = {
  weekly: [
    { label: "Mon", value: 142000 },
    { label: "Tue", value: 168000 },
    { label: "Wed", value: 155000 },
    { label: "Thu", value: 190000 },
    { label: "Fri", value: 176000 },
    { label: "Sat", value: 210000 },
    { label: "Sun", value: 158000 },
  ],
  monthly: [
    { label: "Wk 1", value: 780000 },
    { label: "Wk 2", value: 910000 },
    { label: "Wk 3", value: 860000 },
    { label: "Wk 4", value: 1050000 },
  ],
  yearly: [
    { label: "Jan", value: 640000 },
    { label: "Feb", value: 615000 },
    { label: "Mar", value: 820000 },
    { label: "Apr", value: 910000 },
    { label: "May", value: 780000 },
    { label: "Jun", value: 1040000 },
    { label: "Jul", value: 990000 },
    { label: "Aug", value: 1120000 },
    { label: "Sep", value: 1240000 },
    { label: "Oct", value: 1180000 },
    { label: "Nov", value: 1050000 },
    { label: "Dec", value: 1310000 },
  ],
};

// Mock data, keyed by item `type` — any widget looks up its own data here.
// Swapping this for real API calls later means replacing this file (and
// wiring per-type fetches) with nothing else in the canvas/widget layer
// changing.
export const MOCK_DATA: Record<string, WidgetData> = {
  // Booking & Reservation
  "booking.activeBookings": { value: 24 },
  "booking.inHouseNow": { value: 6 },
  "booking.pendingConfirm": { value: 2, tone: "warn" },
  "booking.volumeChart": { series: BOOKING_VOLUME_BY_PERIOD.weekly },
  "booking.table": {
    today: [
      {
        code: "RSV-1104",
        guest: "N. Somchai",
        unit: "Riverside 4C",
        checkIn: "Sep 13",
        checkOut: "Sep 16",
        status: "Confirmed",
        source: "Online",
      },
      {
        code: "RSV-1098",
        guest: "P. Anong",
        unit: "Riverside 5D",
        checkIn: "Sep 10",
        checkOut: "Sep 13",
        status: "Checked In",
        source: "Direct",
      },
      {
        code: "RSV-1101",
        guest: "T. Kittipat",
        unit: "Riverside 1A",
        checkIn: "Sep 9",
        checkOut: "Sep 13",
        status: "Checked Out",
        source: "Agent",
      },
      {
        code: "RSV-1106",
        guest: "W. Ploy",
        unit: "Riverside 3B",
        checkIn: "Sep 13",
        checkOut: "Sep 14",
        status: "No Show",
        source: "Online",
      },
    ],
    upcoming: [
      {
        code: "RSV-1112",
        guest: "S. Chaiyaporn",
        unit: "Riverside 6B",
        checkIn: "Sep 15",
        checkOut: "Sep 19",
        status: "Confirmed",
        source: "Direct",
      },
      {
        code: "RSV-1117",
        guest: "K. Htet Aung",
        unit: "Riverside 2A",
        checkIn: "Sep 18",
        checkOut: "Sep 22",
        status: "Pending",
        source: "Online",
      },
      {
        code: "RSV-1120",
        guest: "A. Nattapong",
        unit: "Riverside 4C",
        checkIn: "Sep 20",
        checkOut: "Sep 25",
        status: "Confirmed",
        source: "Agent",
      },
      {
        code: "RSV-1123",
        guest: "M. Suda",
        unit: "Riverside 6B",
        checkIn: "Sep 24",
        checkOut: "Sep 27",
        status: "Cancelled",
        source: "Online",
      },
    ],
  },
  "booking.calendar": {
    year: 2026,
    month: 9, // October — 0-indexed, matches October
    bookings: [
      { date: 1, guest: "S. Chaiyaporn", room: "Ballroom A", role: "BOOKING", time: "09:00 - 17:00" },
      { date: 1, guest: "Apex Corp Co., Ltd.", room: "Unit 301", role: "RENTAL", time: "" },
      { date: 4, guest: "K. Htet Aung", room: "Meeting Room 2", role: "BOOKING", time: "10:00 - 12:00" },
      { date: 8, guest: "Siam Logistics", room: "Floor 4 Suite", role: "RENTAL", time: "" },
      { date: 13, guest: "ZERO POINT ONE VENTURES CO., LTD", room: "Room CB-2026-000001", role: "BOOKING", time: "14:00" },
      { date: 24, guest: "P. Anong", room: "Conference 1", role: "BOOKING", time: "13:00 - 18:00" },
      { date: 24, guest: "Nordic Tech Hub", room: "Unit 502", role: "RENTAL", time: "" },
    ],
  },

  // Billing & Payment
  "billing.unpaid": { value: 9 },
  "billing.overdue": { value: 3, tone: "bad" },
  "billing.revenue": { value: "฿1.24M" },
  "billing.revenueTrend": { series: REVENUE_TREND_BY_PERIOD.yearly },
  "billing.invoiceSplit": {
    // Counts line up with the StatCards above: Due Soon + Pending (6+3=9)
    // matches "billing.unpaid", Overdue (3) matches "billing.overdue"
    // exactly, and Paid's amount matches "billing.revenue" (฿1.24M).
    slices: [
      { status: "Paid", count: 34, amount: 1240000, color: "#0ca30c" },
      { status: "Due Soon", count: 6, amount: 180000, color: "#fab219" },
      { status: "Pending", count: 3, amount: 62000, color: "#6366f1" },
      { status: "Overdue", count: 3, amount: 90000, color: "#d03b3b" },
    ],
  },
  "billing.table": {
    invoices: [
      { code: "INV-1042", customer: "Bangkok Coworks", amount: 12500, issued: "Aug 1", due: "Sep 1", status: "Overdue" },
      {
        code: "INV-1038",
        customer: "Lotus Property Group",
        amount: 43000,
        issued: "Jul 28",
        due: "Aug 28",
        status: "Overdue",
      },
      { code: "INV-1029", customer: "Riverside Residences", amount: 34500, issued: "Jul 15", due: "Aug 15", status: "Overdue" },
      { code: "INV-1051", customer: "Siam Ventures Co., Ltd.", amount: 90000, issued: "Sep 5", due: "Sep 12", status: "Due Soon" },
      { code: "INV-1055", customer: "K. Htet Aung", amount: 18500, issued: "Sep 6", due: "Sep 14", status: "Due Soon" },
      { code: "INV-1058", customer: "N. Somchai", amount: 15600, issued: "Sep 8", due: "Sep 16", status: "Pending" },
      { code: "INV-1061", customer: "S. Chaiyaporn", amount: 22000, issued: "Sep 10", due: "Sep 20", status: "Pending" },
      { code: "INV-1002", customer: "Lotus Towers", amount: 128000, issued: "Aug 1", due: "Aug 10", status: "Paid" },
      { code: "INV-1015", customer: "Bangkok Coworks", amount: 96000, issued: "Aug 10", due: "Aug 20", status: "Paid" },
      { code: "INV-1027", customer: "P. Anong", amount: 17500, issued: "Aug 20", due: "Aug 30", status: "Paid" },
    ],
  },
  "billing.calendar": {
    year: 2026,
    month: 8, // September — same default as the other calendars
    events: [
      { date: 1, code: "INV-1042", customer: "Bangkok Coworks", amount: 12500, status: "Overdue" },
      { date: 8, code: "INV-1070", customer: "Lotus Towers", amount: 45000, status: "Paid" },
      { date: 10, code: "INV-1072", customer: "Riverside Residences", amount: 32000, status: "Paid" },
      { date: 12, code: "INV-1051", customer: "Siam Ventures Co., Ltd.", amount: 90000, status: "Due Soon" },
      { date: 14, code: "INV-1055", customer: "K. Htet Aung", amount: 18500, status: "Due Soon" },
      { date: 16, code: "INV-1058", customer: "N. Somchai", amount: 15600, status: "Pending" },
      { date: 20, code: "INV-1061", customer: "S. Chaiyaporn", amount: 22000, status: "Pending" },
    ],
  },

  // Communication & Notification
  "communication.unreadMessages": { value: 14 },
  "communication.openTickets": { value: 5 },
  "communication.recentMessages": {
    items: [
      { title: "S. Chaiyaporn", subtitle: "Asked about early check-in — 10m ago" },
      { title: "Maintenance team", subtitle: "AC repair scheduled — 1h ago" },
      { title: "N. Somchai", subtitle: "Requested extra towels — 3h ago" },
    ],
  },
  "communication.alerts": {
    items: [
      { severity: "warn", message: "3 tickets unanswered for over 24h", time: "1h ago" },
      { severity: "info", message: "Monthly newsletter sent to 240 tenants", time: "5h ago" },
    ],
  },

  // Contract & Agreement
  "contracts.active": { value: 35 },
  "contracts.expiringSoon": { value: 4, tone: "warn" },
  "contracts.pendingSignature": { value: 2 },
  "contracts.renewalRate": {
    rate: 78,
    priorRate: 72,
    renewed: 39,
    dueForRenewal: 50,
    byType: [
      { type: "Rental", rate: 82 },
      { type: "Service", rate: 71 },
      { type: "Other", rate: 65 },
    ],
  },
  "contracts.byType": [
    { label: "Rental", pct: 58 },
    { label: "Service", pct: 30 },
    { label: "Other", pct: 12 },
  ],
  "contracts.table": {
    contracts: [
      { code: "CTR-208", customer: "Riverside Residences", type: "Rental", start: "Jun 1", end: "Sep 30", status: "Expiring Soon" },
      { code: "CTR-214", customer: "Lotus Towers", type: "Rental", start: "Jul 1", end: "Oct 5", status: "Expiring Soon" },
      { code: "CTR-221", customer: "Bangkok Coworks", type: "Service", start: "Sep 1", end: "Sep 30", status: "Pending Signature" },
      { code: "CTR-223", customer: "Siam Ventures Co., Ltd.", type: "Other", start: "Sep 10", end: "Dec 10", status: "Pending Signature" },
      { code: "CTR-190", customer: "K. Htet Aung", type: "Rental", start: "Jan 1", end: "Dec 31", status: "Active" },
      { code: "CTR-195", customer: "S. Chaiyaporn", type: "Rental", start: "Mar 1", end: "Feb 28", status: "Active" },
      { code: "CTR-201", customer: "N. Somchai", type: "Service", start: "May 1", end: "Apr 30", status: "Active" },
      { code: "CTR-176", customer: "Lotus Property Group", type: "Rental", start: "Jan 1", end: "Jun 30", status: "Expired" },
      { code: "CTR-183", customer: "P. Anong", type: "Other", start: "Feb 1", end: "Aug 1", status: "Cancelled" },
    ],
  },
  "contracts.calendar": {
    year: 2026,
    month: 8, // September — matches booking.calendar's default
    events: [
      { date: 9, code: "CTR-221", customer: "Bangkok Coworks", eventType: "Signing" },
      { date: 14, code: "CTR-223", customer: "Siam Ventures Co., Ltd.", eventType: "Signing" },
      { date: 22, code: "CTR-195", customer: "S. Chaiyaporn", eventType: "Renewal" },
      { date: 30, code: "CTR-208", customer: "Riverside Residences", eventType: "Expiry" },
      { date: 30, code: "CTR-201", customer: "N. Somchai", eventType: "Renewal" },
    ],
  },

  // Maintenance
  "maintenance.openRequests": { value: 11 },
  "maintenance.overdueRequests": { value: 2, tone: "bad" },
  "maintenance.avgResolutionTime": { value: "1.8 days" },
  "maintenance.completedThisWeek": { value: 7 },
  "maintenance.requestTrend": {
    series: [
      { label: "Mon", value: 2 },
      { label: "Tue", value: 4 },
      { label: "Wed", value: 3 },
      { label: "Thu", value: 5 },
      { label: "Fri", value: 3 },
      { label: "Sat", value: 4 },
      { label: "Sun", value: 2 },
    ],
  },
  "maintenance.table": {
    requests: [
      { code: "MR-311", unit: "Riverside 4C", issue: "AC not cooling", priority: "High", status: "Overdue" },
      { code: "MR-308", unit: "Riverside 2A", issue: "Water leak in bathroom", priority: "High", status: "Overdue" },
      { code: "MR-315", unit: "Riverside 6B", issue: "Broken door lock", priority: "High", status: "Open" },
      { code: "MR-317", unit: "Lotus Towers A1", issue: "Flickering hallway light", priority: "Medium", status: "Open" },
      { code: "MR-312", unit: "Riverside 5D", issue: "Clogged kitchen sink", priority: "Medium", status: "In Progress" },
      { code: "MR-309", unit: "Riverside 1A", issue: "Squeaky ceiling fan", priority: "Low", status: "In Progress" },
      { code: "MR-301", unit: "Riverside 3B", issue: "Repaint hallway wall", priority: "Low", status: "Completed" },
      { code: "MR-298", unit: "Lotus Towers A2", issue: "Replace smoke detector battery", priority: "Low", status: "Completed" },
      { code: "MR-294", unit: "Riverside 4A", issue: "AC filter replacement", priority: "Medium", status: "Completed" },
    ],
  },

  // Property Management
  "property.totalUnits": { value: 420 },
  "property.occupiedUnits": { value: 350 },
  "property.vacantUnits": { value: 55, tone: "warn" },
  "property.occupancyRate": {
    rate: 83,
    priorRate: 79,
    occupied: 350,
    total: 420,
    byBuilding: [
      { building: "Riverside Residences", rate: 88 },
      { building: "Lotus Towers", rate: 74 },
    ],
  },
  "property.occupancyTrend": {
    series: [
      { label: "Mar", value: 78 },
      { label: "Apr", value: 79 },
      { label: "May", value: 81 },
      { label: "Jun", value: 80 },
      { label: "Jul", value: 82 },
      { label: "Aug", value: 83 },
      { label: "Sep", value: 83 },
    ],
  },
  "property.unitStatusSplit": {
    // Counts derived from totalUnits (420): 350 occupied + 55 vacant + 15
    // in maintenance — matches the existing 83/13/4% split.
    slices: [
      { status: "Occupied", count: 350, color: "#0ca30c" },
      { status: "Vacant", count: 55, color: "#fab219" },
      { status: "Maintenance", count: 15, color: "#ec835a" },
    ],
  },
  "property.tree": {
    rows: [
      { project: "Riverside Residences", building: "Building A", floor: "Floor 1", unit: "101" },
      { project: "Riverside Residences", building: "Building A", floor: "Floor 1", unit: "102" },
      { project: "Riverside Residences", building: "Building A", floor: "Floor 2", unit: "201" },
      { project: "Riverside Residences", building: "Building B", floor: "Floor 1", unit: "101" },
      { project: "Lotus Towers", building: "Building A", floor: "Floor 1", unit: "101" },
    ],
  },
  "property.heatmap": {
    rows: ["Floor 1", "Floor 2"],
    cols: ["Riverside A", "Riverside B", "Lotus A"],
    values: [
      [92, 78, 65],
      [88, null, null],
    ],
  },

  // Rental Service
  "rentalService.activeRentals": { value: 51 },
  "rentalService.expiringSoon": { value: 6, tone: "warn" },
  "rentalService.newThisMonth": { value: 4 },
  "rentalService.avgRent": { value: "฿18,500" },
  "rentalService.table": {
    contracts: [
      { code: "RC-118", customer: "K. Htet Aung", unit: "Riverside 2A", start: "Oct 1", end: "Dec 31", rent: 17000, billingCycle: "Monthly", status: "Expiring Soon" },
      { code: "RC-121", customer: "S. Chaiyaporn", unit: "Riverside 6B", start: "Oct 5", end: "Jan 5", rent: 19500, billingCycle: "Monthly", status: "Expiring Soon" },
      { code: "RC-130", customer: "N. Somchai", unit: "Riverside 4C", start: "Nov 1", end: "Nov 1 next yr", rent: 18000, billingCycle: "Monthly", status: "Upcoming" },
      { code: "RC-132", customer: "P. Anong", unit: "Riverside 5D", start: "Nov 15", end: "Nov 15 next yr", rent: 21000, billingCycle: "Quarterly", status: "Upcoming" },
      { code: "RC-095", customer: "T. Kittipat", unit: "Riverside 1A", start: "Jan 1", end: "Dec 31", rent: 16500, billingCycle: "Monthly", status: "Active" },
      { code: "RC-101", customer: "W. Ploy", unit: "Lotus Towers A1", start: "Feb 1", end: "Jan 31 next yr", rent: 20000, billingCycle: "Monthly", status: "Active" },
      { code: "RC-108", customer: "A. Nattapong", unit: "Riverside 3B", start: "Mar 1", end: "Feb 28 next yr", rent: 18500, billingCycle: "Semi-Annually", status: "Active" },
      { code: "RC-112", customer: "M. Suda", unit: "Lotus Towers A2", start: "Apr 1", end: "Mar 31 next yr", rent: 22500, billingCycle: "Annually", status: "Active" },
      { code: "RC-072", customer: "Bangkok Coworks", unit: "Riverside 4A", start: "Jan 1", end: "Jun 30", rent: 15500, billingCycle: "Monthly", status: "Expired" },
    ],
  },

  // Service Offers
  "serviceCatalog.activeOffers": { value: 19 },
  "serviceCatalog.inactiveOffers": { value: 4 },
  "serviceCatalog.offerSplit": {
    slices: [
      { status: "Active", count: 19, color: "#0ca30c" },
      { status: "Inactive", count: 4, color: "#78716c" },
    ],
  },
  "serviceCatalog.table": {
    offers: [
      { code: "SVC-004", name: "Deep cleaning", price: 1200, billingCycle: "One-time", status: "Active" },
      { code: "SVC-011", name: "Monthly housekeeping", price: 2500, billingCycle: "Monthly", status: "Active" },
      { code: "SVC-007", name: "Laundry service", price: 800, billingCycle: "Monthly", status: "Active" },
      { code: "SVC-015", name: "Gym access", price: 1500, billingCycle: "Quarterly", status: "Active" },
      { code: "SVC-002", name: "Parking space", price: 3000, billingCycle: "Annual", status: "Active" },
      { code: "SVC-009", name: "Pest control", price: 1800, billingCycle: "Semi-Annually", status: "Active" },
      { code: "SVC-018", name: "Airport transfer", price: 600, billingCycle: "One-time", status: "Inactive" },
      { code: "SVC-021", name: "Pet care add-on", price: 1000, billingCycle: "Monthly", status: "Inactive" },
    ],
  },

  // People
  "user.totalCustomers": { value: 240 },
  "user.totalStaff": { value: 42 },
  "user.newSignupsTrend": {
    series: [
      { label: "Mar", value: 8 },
      { label: "Apr", value: 12 },
      { label: "May", value: 6 },
      { label: "Jun", value: 14 },
      { label: "Jul", value: 10 },
      { label: "Aug", value: 9 },
      { label: "Sep", value: 11 },
    ],
  },
  "user.roleSplit": {
    // Counts sum to 282 = totalCustomers (240) + totalStaff (42) above.
    slices: [
      { role: "Tenant", count: 209, color: "#e7ae59" },
      { role: "Customer", count: 51, color: "#0d9488" },
      { role: "Staff", count: 22, color: "#6366f1" },
    ],
  },
  "user.table": {
    people: [
      { name: "S. Chaiyaporn", email: "s.chaiyaporn@example.com", role: "Tenant", status: "Active", joined: "Sep 8" },
      { name: "K. Htet Aung", email: "k.htetaung@example.com", role: "Tenant", status: "Active", joined: "Sep 6" },
      { name: "N. Somchai", email: "n.somchai@example.com", role: "Tenant", status: "Active", joined: "Aug 28" },
      { name: "Bangkok Coworks", email: "billing@bangkokcoworks.com", role: "Customer", status: "Active", joined: "Aug 10" },
      { name: "Siam Ventures Co., Ltd.", email: "accounts@siamventures.co.th", role: "Customer", status: "Active", joined: "Jul 22" },
      { name: "P. Anong", email: "p.anong@example.com", role: "Tenant", status: "Inactive", joined: "Jun 15" },
      { name: "S. Anan", email: "s.anan@company.internal", role: "Staff", status: "Active", joined: "Feb 1" },
      { name: "P. Chai", email: "p.chai@company.internal", role: "Staff", status: "Active", joined: "Mar 10" },
      { name: "Lotus Property Group", email: "info@lotuspg.com", role: "Customer", status: "Blacklisted", joined: "Jan 5" },
    ],
  },

  // Cross-Module
  "crossModule.customerSnapshot": {
    // Same customer list + shares as the real dashboard's mock
    // (workspace-customers.mock.ts, dashboard.mock.ts CUSTOMER_SHARE).
    customers: [
      { id: "cust-1", name: "Siam Ventures Co., Ltd." },
      { id: "cust-2", name: "Bangkok Coworks" },
      { id: "cust-3", name: "Lotus Property Group" },
      { id: "cust-4", name: "Riverside Residences" },
    ],
    items: [
      { key: "bookings", label: "Bookings This Period", baseValue: 24 },
      { key: "contracts", label: "Active Contracts", baseValue: 35 },
      { key: "expiringSoon", label: "Contracts Expiring Soon", baseValue: 4, tone: "warn" },
      { key: "unpaid", label: "Unpaid Invoices", baseValue: 9 },
      { key: "overdue", label: "Overdue Invoices", baseValue: 3, tone: "bad" },
      { key: "revenue", label: "Revenue", baseValue: 1240000, format: "currency" },
    ],
  },

  "crossModule.roomAvailability": {},
};

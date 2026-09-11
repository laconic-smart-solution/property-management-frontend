// Mock data, keyed by item `type` — any widget looks up its own data here.
// Swapping this for real API calls later means replacing this file (and
// wiring per-type fetches) with nothing else in the canvas/widget layer
// changing.
export const MOCK_DATA = {
  // Booking & Reservation
  "booking.activeBookings": { value: 24 },
  "booking.inHouseNow": { value: 6 },
  "booking.pendingConfirm": { value: 2, tone: "warn" },
  "booking.avgStay": { value: "3.2 nights" },
  "booking.volumeChart": { values: [3, 5, 2, 6, 4, 7, 5], labels: ["1", "2", "3", "4", "5", "6", "7"] },
  "booking.sourceBreakdown": [
    { label: "Online", pct: 46 },
    { label: "Walk-in", pct: 28 },
    { label: "Agent", pct: 18 },
    { label: "Corporate", pct: 8 },
  ],
  "booking.table": {
    columns: ["Guest", "Check-in", "Check-out", "Unit", "Status"],
    groups: [
      { label: "Today", rows: [["N. Somchai", "Sep 7", "Sep 9", "Riverside 4C", "Confirmed"]] },
      {
        label: "Upcoming",
        rows: [
          ["S. Chaiyaporn", "Sep 8", "Sep 12", "Riverside 6B", "Confirmed"],
          ["K. Htet Aung", "Sep 9", "Sep 15", "Riverside 2A", "Pending"],
        ],
      },
    ],
  },
  "booking.guestList": {
    items: [
      { title: "N. Somchai", subtitle: "Riverside 4C · checks out Sep 9" },
      { title: "S. Chaiyaporn", subtitle: "Riverside 6B · arrives Sep 8" },
      { title: "K. Htet Aung", subtitle: "Riverside 2A · pending confirmation" },
    ],
  },
  "booking.calendar": {
    days: [
      { date: 7, label: "2 check-ins" },
      { date: 9, label: "1 check-out" },
      { date: 12, label: "1 check-out" },
      { date: 15, label: "1 check-out" },
    ],
  },

  // Billing & Payment
  "billing.unpaid": { value: 9 },
  "billing.overdue": { value: 3, tone: "bad" },
  "billing.dueToday": { value: "฿48,200" },
  "billing.revenue": { value: "฿1.24M" },
  "billing.revenueTrend": { values: [820, 910, 780, 1040, 990, 1120, 1240], labels: ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"] },
  "billing.collectionRate": { value: 87 },
  "billing.aging": [
    { label: "0–30 days", pct: 62 },
    { label: "31–60 days", pct: 24 },
    { label: "61–90 days", pct: 9 },
    { label: "90+ days", pct: 5 },
  ],
  "billing.invoiceSplit": [
    { label: "Paid", pct: 72, color: "#3f8f5f" },
    { label: "Due soon", pct: 15, color: "#b4832a" },
    { label: "Overdue", pct: 13, color: "#b04b34" },
  ],
  "billing.table": {
    columns: ["Invoice #", "Customer", "Amount", "Due", "Status"],
    groups: [
      {
        label: "Overdue",
        rows: [
          ["INV-1042", "Bangkok Coworks", "฿12,500", "Sep 1", "Overdue"],
          ["INV-1038", "Lotus Property Group", "฿4,300", "Aug 28", "Overdue"],
        ],
      },
      { label: "Due soon", rows: [["INV-1051", "Siam Ventures Co., Ltd.", "฿9,000", "Sep 12", "Due soon"]] },
    ],
  },

  // Communication & Notification
  "communication.unreadMessages": { value: 14 },
  "communication.openTickets": { value: 5 },
  "communication.avgResponseTime": { value: "2.1 hrs" },
  "communication.messageVolume": { values: [12, 18, 9, 22, 15, 20, 17], labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] },
  "communication.channelSplit": [
    { label: "Email", pct: 54 },
    { label: "SMS", pct: 31 },
    { label: "Push", pct: 15 },
  ],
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
  "contracts.renewalRate": { value: 78 },
  "contracts.expiryTimeline": { values: [1, 2, 0, 3, 1, 4], labels: ["Apr", "May", "Jun", "Jul", "Aug", "Sep"] },
  "contracts.byType": [
    { label: "Lease", pct: 58 },
    { label: "Service", pct: 30 },
    { label: "Other", pct: 12 },
  ],
  "contracts.table": {
    columns: ["Contract #", "Customer", "Period", "Status"],
    groups: [{ label: "Expiring soon", rows: [["CTR-208", "Riverside Residences", "Jun 1 – Sep 30", "Expiring soon"]] }],
  },

  // Maintenance
  "maintenance.openRequests": { value: 11 },
  "maintenance.overdueRequests": { value: 2, tone: "bad" },
  "maintenance.avgResolutionTime": { value: "1.8 days" },
  "maintenance.completedThisWeek": { value: 7 },
  "maintenance.requestsByPriority": [
    { label: "High", pct: 20, color: "#b04b34" },
    { label: "Medium", pct: 45, color: "#b4832a" },
    { label: "Low", pct: 35, color: "#3f8f5f" },
  ],
  "maintenance.requestTrend": { values: [4, 6, 3, 8, 5, 7, 6], labels: ["1", "2", "3", "4", "5", "6", "7"] },
  "maintenance.table": {
    columns: ["Request #", "Unit", "Issue", "Priority", "Status"],
    groups: [{ label: "Open", rows: [["MR-311", "Riverside 4C", "AC not cooling", "High", "In progress"]] }],
  },
  "maintenance.technicianQueue": {
    items: [
      { title: "S. Anan", subtitle: "3 requests assigned" },
      { title: "P. Chai", subtitle: "1 request assigned" },
    ],
  },

  // Property Management
  "property.totalUnits": { value: 420 },
  "property.occupiedUnits": { value: 350 },
  "property.vacantUnits": { value: 55, tone: "warn" },
  "property.occupancyRate": { value: 83 },
  "property.occupancyTrend": { values: [78, 79, 81, 80, 82, 83, 83], labels: ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"] },
  "property.unitStatusSplit": [
    { label: "Occupied", pct: 83, color: "#3f8f5f" },
    { label: "Vacant", pct: 13, color: "#b4832a" },
    { label: "Maintenance", pct: 4, color: "#b04b34" },
  ],
  "property.tree": {
    nodes: [
      {
        label: "Riverside Residences",
        children: [
          { label: "Building A", children: [{ label: "Floor 1 — 12 units" }, { label: "Floor 2 — 12 units" }] },
          { label: "Building B", children: [{ label: "Floor 1 — 10 units" }] },
        ],
      },
      { label: "Lotus Towers", children: [{ label: "Building A", children: [{ label: "Floor 1 — 8 units" }] }] },
    ],
  },
  "property.heatmap": {
    rows: ["Floor 1", "Floor 2", "Floor 3", "Floor 4"],
    cols: ["Bldg A", "Bldg B", "Bldg C"],
    values: [
      [92, 78, 65],
      [88, 81, 70],
      [95, 60, 55],
      [100, 90, 40],
    ],
  },

  // Rental Service
  "rentalService.activeRentals": { value: 51 },
  "rentalService.expiringSoon": { value: 6, tone: "warn" },
  "rentalService.newThisMonth": { value: 4 },
  "rentalService.avgRent": { value: "฿18,500" },
  "rentalService.expiryTimeline": { values: [2, 4, 1, 6, 3, 5], labels: ["Apr", "May", "Jun", "Jul", "Aug", "Sep"] },
  "rentalService.table": {
    columns: ["Contract #", "Customer", "Unit", "Period", "Rent"],
    groups: [{ label: "Expiring soon", rows: [["RC-118", "K. Htet Aung", "Riverside 2A", "Oct 1 – Dec 31", "฿17,000"]] }],
  },

  // Service Offers
  "serviceCatalog.activeOffers": { value: 19 },
  "serviceCatalog.inactiveOffers": { value: 4 },
  "serviceCatalog.topSubscribed": [
    { label: "Deep cleaning", pct: 38 },
    { label: "Laundry", pct: 27 },
    { label: "Parking", pct: 22 },
    { label: "Gym access", pct: 13 },
  ],
  "serviceCatalog.offerSplit": [
    { label: "Active", pct: 83, color: "#3f8f5f" },
    { label: "Inactive", pct: 17, color: "#78716c" },
  ],
  "serviceCatalog.table": {
    columns: ["Service", "Code", "Price", "Status"],
    groups: [{ label: "Active", rows: [["Deep cleaning", "SVC-004", "฿1,200", "Active"]] }],
  },

  // People
  "user.totalCustomers": { value: 240 },
  "user.totalTenants": { value: 210 },
  "user.totalStaff": { value: 42 },
  "user.newSignupsTrend": { values: [8, 12, 6, 14, 10, 9, 11], labels: ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"] },
  "user.roleSplit": [
    { label: "Tenant", pct: 74 },
    { label: "Customer", pct: 18 },
    { label: "Staff", pct: 8 },
  ],
  "user.table": {
    columns: ["Name", "Role", "Email", "Status"],
    groups: [{ label: "Recently added", rows: [["S. Chaiyaporn", "Tenant", "s.chaiyaporn@example.com", "Active"]] }],
  },

  // Cross-Module
  "crossModule.revenueVsOccupancy": { values: [78, 82, 80, 83, 84, 83, 83], labels: ["Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"] },
  "crossModule.orgSnapshot": { value: 4 },
  "crossModule.quickActions": {
    actions: [{ label: "New booking" }, { label: "New invoice" }, { label: "New maintenance request" }, { label: "New rental contract" }],
  },
  "crossModule.alerts": {
    items: [
      { severity: "bad", message: "3 invoices overdue over 60 days", time: "20m ago" },
      { severity: "warn", message: "6 rental contracts expiring within 30 days", time: "2h ago" },
      { severity: "info", message: "Occupancy crossed 80% this month", time: "1d ago" },
    ],
  },
};

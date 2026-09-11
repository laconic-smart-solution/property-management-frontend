// The item catalog — source of truth for the palette and the canvas.
// Domains map to this repo's real modules: booking-reservation, billing
// (admin-host), communication-notification, contract-agreement,
// maintenance-service, property-management, rental-service, service-offer,
// tenant/staff (role-and-permission + tenant-management), and cross-module.
//
// Sizing is no longer a per-item `w` here — every widget *type* declares
// which size variants it supports (and its default) in card-variants.js.
// A placed widget starts at its default variant; the size can be changed
// afterward via the hover-revealed picker on the card itself.
export const ITEM_CATALOG = {
  booking: {
    label: "Booking & Reservation",
    items: [
      { type: "booking.activeBookings", label: "Active Bookings", widget: "StatCard", dataMode: "period" },
      { type: "booking.inHouseNow", label: "In-house Now", widget: "StatCard", dataMode: "live" },
      { type: "booking.pendingConfirm", label: "Pending Confirmation", widget: "StatCard", dataMode: "live" },
      { type: "booking.avgStay", label: "Avg Length of Stay", widget: "StatCard", dataMode: "period" },
      { type: "booking.volumeChart", label: "Booking Volume", widget: "BarChartMini", dataMode: "period" },
      { type: "booking.sourceBreakdown", label: "Booking Source", widget: "RankedBarList", dataMode: "period" },
      { type: "booking.table", label: "Bookings Table", widget: "DataTable", dataMode: "mixed" },
      { type: "booking.guestList", label: "Guest List", widget: "ListWidget", dataMode: "reference" },
      { type: "booking.calendar", label: "Check-in/out Calendar", widget: "CalendarWidget", dataMode: "live" },
    ],
  },
  billing: {
    label: "Billing & Payment",
    items: [
      { type: "billing.unpaid", label: "Unpaid Invoices", widget: "StatCard", dataMode: "live" },
      { type: "billing.overdue", label: "Overdue Invoices", widget: "StatCard", dataMode: "live" },
      { type: "billing.dueToday", label: "Due Today Amount", widget: "StatCard", dataMode: "live" },
      { type: "billing.revenue", label: "Revenue", widget: "StatCard", dataMode: "period" },
      { type: "billing.revenueTrend", label: "Revenue Trend", widget: "BarChartMini", dataMode: "period" },
      { type: "billing.collectionRate", label: "Collection Rate", widget: "Gauge", dataMode: "period" },
      { type: "billing.aging", label: "Receivables Aging", widget: "RankedBarList", dataMode: "live" },
      { type: "billing.invoiceSplit", label: "Invoice Status Split", widget: "DonutChart", dataMode: "period" },
      { type: "billing.table", label: "Invoices Table", widget: "DataTable", dataMode: "mixed" },
    ],
  },
  communication: {
    label: "Communication & Notification",
    items: [
      { type: "communication.unreadMessages", label: "Unread Messages", widget: "StatCard", dataMode: "live" },
      { type: "communication.openTickets", label: "Open Tickets", widget: "StatCard", dataMode: "live" },
      { type: "communication.avgResponseTime", label: "Avg Response Time", widget: "StatCard", dataMode: "period" },
      { type: "communication.messageVolume", label: "Message Volume", widget: "BarChartMini", dataMode: "period" },
      { type: "communication.channelSplit", label: "Channel Split", widget: "DonutChart", dataMode: "period" },
      { type: "communication.recentMessages", label: "Recent Messages", widget: "ListWidget", dataMode: "live" },
      { type: "communication.alerts", label: "Communication Alerts", widget: "AlertFeed", dataMode: "live" },
    ],
  },
  contracts: {
    label: "Contract & Agreement",
    items: [
      { type: "contracts.active", label: "Active Contracts", widget: "StatCard", dataMode: "live" },
      { type: "contracts.expiringSoon", label: "Expiring Soon", widget: "StatCard", dataMode: "period" },
      { type: "contracts.pendingSignature", label: "Pending Signature", widget: "StatCard", dataMode: "live" },
      { type: "contracts.renewalRate", label: "Renewal Rate", widget: "Gauge", dataMode: "period" },
      { type: "contracts.expiryTimeline", label: "Expiry Timeline", widget: "BarChartMini", dataMode: "period" },
      { type: "contracts.byType", label: "Contracts by Type", widget: "DonutChart", dataMode: "live" },
      { type: "contracts.table", label: "Contracts Table", widget: "DataTable", dataMode: "mixed" },
    ],
  },
  maintenance: {
    label: "Maintenance",
    items: [
      { type: "maintenance.openRequests", label: "Open Requests", widget: "StatCard", dataMode: "live" },
      { type: "maintenance.overdueRequests", label: "Overdue Requests", widget: "StatCard", dataMode: "live" },
      { type: "maintenance.avgResolutionTime", label: "Avg Resolution Time", widget: "StatCard", dataMode: "period" },
      { type: "maintenance.completedThisWeek", label: "Completed This Week", widget: "StatCard", dataMode: "period" },
      { type: "maintenance.requestsByPriority", label: "Requests by Priority", widget: "DonutChart", dataMode: "live" },
      { type: "maintenance.requestTrend", label: "Request Trend", widget: "BarChartMini", dataMode: "period" },
      { type: "maintenance.table", label: "Requests Table", widget: "DataTable", dataMode: "mixed" },
      { type: "maintenance.technicianQueue", label: "Technician Queue", widget: "ListWidget", dataMode: "live" },
    ],
  },
  property: {
    label: "Property Management",
    items: [
      { type: "property.totalUnits", label: "Total Units", widget: "StatCard", dataMode: "live" },
      { type: "property.occupiedUnits", label: "Occupied Units", widget: "StatCard", dataMode: "live" },
      { type: "property.vacantUnits", label: "Vacant Units", widget: "StatCard", dataMode: "live" },
      { type: "property.occupancyRate", label: "Occupancy Rate", widget: "Gauge", dataMode: "live" },
      { type: "property.occupancyTrend", label: "Occupancy Trend", widget: "BarChartMini", dataMode: "period" },
      { type: "property.unitStatusSplit", label: "Unit Status Split", widget: "DonutChart", dataMode: "live" },
      { type: "property.tree", label: "Project / Building / Unit Tree", widget: "PropertyTree", dataMode: "reference" },
      { type: "property.heatmap", label: "Occupancy Heatmap", widget: "HeatmapWidget", dataMode: "live" },
    ],
  },
  rentalService: {
    label: "Rental Service",
    items: [
      { type: "rentalService.activeRentals", label: "Active Rentals", widget: "StatCard", dataMode: "live" },
      { type: "rentalService.expiringSoon", label: "Expiring Soon", widget: "StatCard", dataMode: "period" },
      { type: "rentalService.newThisMonth", label: "New This Month", widget: "StatCard", dataMode: "period" },
      { type: "rentalService.avgRent", label: "Avg Rent", widget: "StatCard", dataMode: "period" },
      { type: "rentalService.expiryTimeline", label: "Expiry Timeline", widget: "BarChartMini", dataMode: "period" },
      { type: "rentalService.table", label: "Rental Contracts Table", widget: "DataTable", dataMode: "mixed" },
    ],
  },
  serviceCatalog: {
    label: "Service Offers",
    items: [
      { type: "serviceCatalog.activeOffers", label: "Active Offers", widget: "StatCard", dataMode: "live" },
      { type: "serviceCatalog.inactiveOffers", label: "Inactive Offers", widget: "StatCard", dataMode: "live" },
      { type: "serviceCatalog.topSubscribed", label: "Top Subscribed", widget: "RankedBarList", dataMode: "period" },
      { type: "serviceCatalog.offerSplit", label: "Offer Status Split", widget: "DonutChart", dataMode: "live" },
      { type: "serviceCatalog.table", label: "Service Offers Table", widget: "DataTable", dataMode: "mixed" },
    ],
  },
  user: {
    label: "People",
    items: [
      { type: "user.totalCustomers", label: "Total Customers", widget: "StatCard", dataMode: "live" },
      { type: "user.totalTenants", label: "Total Tenants", widget: "StatCard", dataMode: "live" },
      { type: "user.totalStaff", label: "Total Staff", widget: "StatCard", dataMode: "live" },
      { type: "user.newSignupsTrend", label: "New Signups Trend", widget: "BarChartMini", dataMode: "period" },
      { type: "user.roleSplit", label: "Role Split", widget: "DonutChart", dataMode: "live" },
      { type: "user.table", label: "People Table", widget: "DataTable", dataMode: "mixed" },
    ],
  },
  crossModule: {
    label: "Cross-Module",
    items: [
      { type: "crossModule.revenueVsOccupancy", label: "Revenue vs Occupancy", widget: "BarChartMini", dataMode: "period" },
      { type: "crossModule.orgSnapshot", label: "Organization Snapshot", widget: "StatCard", dataMode: "live" },
      { type: "crossModule.quickActions", label: "Quick Actions", widget: "QuickActionsBar", dataMode: "live" },
      { type: "crossModule.alerts", label: "Critical Alerts", widget: "AlertFeed", dataMode: "live" },
    ],
  },
};

// Flat lookup used by the canvas/renderer
export const ITEM_BY_TYPE = Object.values(ITEM_CATALOG)
  .flatMap((domain) => domain.items)
  .reduce((acc, item) => ({ ...acc, [item.type]: item }), {});

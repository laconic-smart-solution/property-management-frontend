import {
  Building2,
  CalendarCheck,
  FileSignature,
  Filter,
  KeyRound,
  MessageSquare,
  Package,
  Receipt,
  Users,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { WidgetType } from "./card-variants";

// The item catalog — source of truth for the palette and the canvas.
// Domains map to this repo's real modules: booking-reservation, billing
// (admin-host), communication-notification, contract-agreement,
// maintenance-service, property-management, rental-service, service-offer,
// tenant/staff (role-and-permission + tenant-management), and cross-module.
//
// Sizing is not a per-item field here — every widget *type* declares which
// size variants it supports (and its default) in card-variants.ts. A
// placed widget starts at its default variant; the size can be changed
// afterward via the hover-revealed picker on the card itself.
export type CatalogItemInput = {
  type: string;
  label: string;
  widget: WidgetType;
  dataMode: "live" | "period" | "mixed" | "reference";
  /** Overrides the domain's icon/accent for this one item — used by Quick
   * Actions, where each button represents a different real module and
   * should carry that module's own color, not the "Quick Actions" domain's. */
  icon?: LucideIcon;
  accent?: string;
  /** Overrides the domain's route for this one item — e.g. Quick Actions'
   * "Create Invoice" goes to the real create form, not the module's list page. */
  route?: string;
};

export type CatalogItem = CatalogItemInput & {
  /** Denormalized from the item's domain, for the icon badge on placed cards. */
  icon: LucideIcon;
  accent: string;
  /** Real admin-host route this item's "view details"/action should open — undefined if there's no single real destination (e.g. Cross-Module). */
  route?: string;
};

export type CatalogDomain = {
  label: string;
  icon: LucideIcon;
  accent: string;
  /** Real admin-host route for this module's list/overview page — see module-registry.tsx. */
  route?: string;
  items: CatalogItemInput[];
};

export const ITEM_CATALOG: Record<string, CatalogDomain> = {
  booking: {
    label: "Booking & Reservation",
    icon: CalendarCheck,
    accent: "#e7ae59",
    route: "/bookings",
    items: [
      { type: "booking.activeBookings", label: "Active Bookings", widget: "StatCard", dataMode: "period" },
      { type: "booking.inHouseNow", label: "In-house Now", widget: "StatCard", dataMode: "live" },
      { type: "booking.pendingConfirm", label: "Pending Confirmation", widget: "StatCard", dataMode: "live" },
      { type: "booking.volumeChart", label: "Booking Volume", widget: "BookingVolumeChart", dataMode: "period" },
      { type: "booking.table", label: "Bookings Table", widget: "BookingTable", dataMode: "mixed" },
      { type: "booking.calendar", label: "Check-in/out Calendar", widget: "CalendarWidget", dataMode: "live" },
    ],
  },
  billing: {
    label: "Billing & Payment",
    icon: Receipt,
    accent: "#0d9488",
    route: "/billing",
    items: [
      { type: "billing.unpaid", label: "Unpaid Invoices", widget: "StatCard", dataMode: "live" },
      { type: "billing.overdue", label: "Overdue Invoices", widget: "StatCard", dataMode: "live" },
      { type: "billing.revenue", label: "Revenue", widget: "StatCard", dataMode: "period" },
      { type: "billing.revenueTrend", label: "Revenue Trend", widget: "RevenueTrendChart", dataMode: "period" },
      {
        type: "billing.invoiceSplit",
        label: "Invoice Status Split",
        widget: "InvoiceStatusDonut",
        dataMode: "period",
      },
      { type: "billing.table", label: "Invoices Table", widget: "InvoiceTable", dataMode: "mixed" },
      { type: "billing.calendar", label: "Due Date Calendar", widget: "BillingCalendarWidget", dataMode: "live" },
    ],
  },
  communication: {
    label: "Communication & Notification",
    icon: MessageSquare,
    accent: "#6366f1",
    route: "/communications",
    items: [
      { type: "communication.unreadMessages", label: "Unread Messages", widget: "StatCard", dataMode: "live" },
      { type: "communication.openTickets", label: "Open Tickets", widget: "StatCard", dataMode: "live" },
      { type: "communication.recentMessages", label: "Recent Messages", widget: "ListWidget", dataMode: "live" },
      { type: "communication.alerts", label: "Communication Alerts", widget: "AlertFeed", dataMode: "live" },
    ],
  },
  contracts: {
    label: "Contract & Agreement",
    icon: FileSignature,
    accent: "#f97316",
    route: "/contracts",
    items: [
      { type: "contracts.active", label: "Active Contracts", widget: "StatCard", dataMode: "live" },
      { type: "contracts.expiringSoon", label: "Expiring Soon", widget: "StatCard", dataMode: "period" },
      { type: "contracts.pendingSignature", label: "Pending Signature", widget: "StatCard", dataMode: "live" },
      { type: "contracts.renewalRate", label: "Renewal Rate", widget: "RenewalRateGauge", dataMode: "period" },
      { type: "contracts.byType", label: "Contracts by Type", widget: "PolarAreaChart", dataMode: "live" },
      { type: "contracts.table", label: "Contracts Table", widget: "ContractTable", dataMode: "mixed" },
      {
        type: "contracts.calendar",
        label: "Signing/Expiry Calendar",
        widget: "ContractCalendarWidget",
        dataMode: "live",
      },
    ],
  },
  maintenance: {
    label: "Maintenance",
    icon: Wrench,
    accent: "#dc2626",
    route: "/maintenance",
    items: [
      { type: "maintenance.openRequests", label: "Open Requests", widget: "StatCard", dataMode: "live" },
      { type: "maintenance.overdueRequests", label: "Overdue Requests", widget: "StatCard", dataMode: "live" },
      { type: "maintenance.avgResolutionTime", label: "Avg Resolution Time", widget: "StatCard", dataMode: "period" },
      { type: "maintenance.completedThisWeek", label: "Completed This Week", widget: "StatCard", dataMode: "period" },
      { type: "maintenance.requestTrend", label: "Request Trend", widget: "RequestTrendChart", dataMode: "period" },
      { type: "maintenance.table", label: "Requests Table", widget: "MaintenanceRequestTable", dataMode: "mixed" },
    ],
  },
  property: {
    label: "Property Management",
    icon: Building2,
    accent: "#78716c",
    route: "/properties/overall",
    items: [
      { type: "property.totalUnits", label: "Total Units", widget: "StatCard", dataMode: "live" },
      { type: "property.occupiedUnits", label: "Occupied Units", widget: "StatCard", dataMode: "live" },
      { type: "property.vacantUnits", label: "Vacant Units", widget: "StatCard", dataMode: "live" },
      { type: "property.occupancyRate", label: "Occupancy Rate", widget: "OccupancyRateGauge", dataMode: "live" },
      { type: "property.occupancyTrend", label: "Occupancy Trend", widget: "OccupancyTrendChart", dataMode: "period" },
      { type: "property.unitStatusSplit", label: "Unit Status Split", widget: "UnitStatusDonut", dataMode: "live" },
      {
        type: "property.tree",
        label: "Project / Building / Unit Tree",
        widget: "PropertyHierarchyTable",
        dataMode: "reference",
      },
      { type: "property.heatmap", label: "Occupancy Heatmap", widget: "HeatmapWidget", dataMode: "live" },
    ],
  },
  rentalService: {
    label: "Rental Service",
    icon: KeyRound,
    accent: "#0d9488",
    route: "/rental-service",
    items: [
      { type: "rentalService.activeRentals", label: "Active Rentals", widget: "StatCard", dataMode: "live" },
      { type: "rentalService.expiringSoon", label: "Expiring Soon", widget: "StatCard", dataMode: "period" },
      { type: "rentalService.newThisMonth", label: "New This Month", widget: "StatCard", dataMode: "period" },
      { type: "rentalService.avgRent", label: "Avg Rent", widget: "StatCard", dataMode: "period" },
      { type: "rentalService.table", label: "Rental Contracts Table", widget: "RentalContractTable", dataMode: "mixed" },
    ],
  },
  serviceCatalog: {
    label: "Service Offers",
    icon: Package,
    accent: "#6366f1",
    route: "/service-offer",
    items: [
      { type: "serviceCatalog.activeOffers", label: "Active Offers", widget: "StatCard", dataMode: "live" },
      { type: "serviceCatalog.inactiveOffers", label: "Inactive Offers", widget: "StatCard", dataMode: "live" },
      { type: "serviceCatalog.offerSplit", label: "Offer Status Split", widget: "OfferStatusDonut", dataMode: "live" },
      { type: "serviceCatalog.table", label: "Service Offers Table", widget: "ServiceOfferTable", dataMode: "mixed" },
    ],
  },
  user: {
    label: "People",
    icon: Users,
    accent: "#f97316",
    route: "/tenants",
    items: [
      { type: "user.totalCustomers", label: "Total Customers", widget: "StatCard", dataMode: "live" },
      { type: "user.totalStaff", label: "Total Staff", widget: "StatCard", dataMode: "live" },
      { type: "user.newSignupsTrend", label: "New Signups Trend", widget: "SignupTrendChart", dataMode: "period" },
      { type: "user.roleSplit", label: "Role Split", widget: "RoleSplitDonut", dataMode: "live" },
      { type: "user.table", label: "People Table", widget: "PeopleTable", dataMode: "mixed" },
    ],
  },
  crossModule: {
    label: "Cross-Module",
    icon: Filter,
    accent: "#6366f1",
    items: [
      {
        type: "crossModule.customerSnapshot",
        label: "Customer Snapshot Group",
        widget: "CustomerSnapshotGroup",
        dataMode: "live",
      },
      {
        type: "crossModule.roomAvailability",
        label: "Room Availability",
        widget: "RoomAvailabilityDisplay",
        dataMode: "live",
      },
    ],
  },
  // One quick-action button per module, each carrying that module's own
  // icon/accent (not this domain's) via the per-item override — a compact
  // "bar"-sized tile meant to sit alongside others, not a bundled action bar.
  quickActions: {
    label: "Quick Actions",
    icon: Zap,
    accent: "#e7ae59",
    items: [
      {
        type: "quickActions.addBooking",
        label: "Add Booking",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: CalendarCheck,
        accent: "#e7ae59",
        route: "/bookings",
      },
      {
        type: "quickActions.createInvoice",
        label: "Create Invoice",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: Receipt,
        accent: "#0d9488",
        // Real create-invoice form route (admin-host module-registry.tsx),
        // not just the invoices list.
        route: "/billing/tax-invoice/new",
      },
      {
        type: "quickActions.sendMessage",
        label: "Send Message",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: MessageSquare,
        accent: "#6366f1",
        route: "/communications",
      },
      {
        type: "quickActions.newContract",
        label: "New Contract",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: FileSignature,
        accent: "#f97316",
        route: "/contracts",
      },
      {
        type: "quickActions.newRequest",
        label: "New Maintenance Request",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: Wrench,
        accent: "#dc2626",
        route: "/maintenance",
      },
      {
        type: "quickActions.addUnit",
        label: "Add Unit",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: Building2,
        accent: "#78716c",
        route: "/properties/overall",
      },
      {
        type: "quickActions.newRental",
        label: "New Rental Contract",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: KeyRound,
        accent: "#0d9488",
        route: "/rental-service",
      },
      {
        type: "quickActions.addServiceOffer",
        label: "Add Service Offer",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: Package,
        accent: "#6366f1",
        route: "/service-offer",
      },
      {
        type: "quickActions.addPerson",
        label: "Add Person",
        widget: "QuickActionButton",
        dataMode: "reference",
        icon: Users,
        accent: "#f97316",
        route: "/tenants",
      },
    ],
  },
};

// Flat lookup used by the canvas/renderer — carries each item's domain
// icon/accent along with it, denormalized, so a placed widget doesn't need
// to know which domain it came from to render its icon badge.
export const ITEM_BY_TYPE: Record<string, CatalogItem> = Object.values(ITEM_CATALOG).reduce(
  (acc: Record<string, CatalogItem>, domain) => {
    for (const item of domain.items) {
      acc[item.type] = {
        ...item,
        icon: item.icon ?? domain.icon,
        accent: item.accent ?? domain.accent,
        route: item.route ?? domain.route,
      };
    }
    return acc;
  },
  {},
);

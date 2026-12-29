/**
 * Product modules and their permissions. Checkbox/API state uses `code` only (never show `code` in the UI).
 * `key` is the stable permission string for the backend; `name` and `description` are for display.
 */
export type PermissionDefinition = {
  name: string;
  code: number;
  description: string;
  key: string;
};

export const PERMISSION_DOMAINS = [
  {
    id: "property-management",
    name: "Property Management",
    permissions: [
      {
        name: "View Project List",
        code: 1001,
        description: "Allow viewing project list",
        key: "property-management.view.project-list",
      },
      {
        name: "View Hierarchy",
        code: 1002,
        description: "Allow viewing hierarchy",
        key: "property-management.view.hierarchy",
      },
      {
        name: "View Project Detail",
        code: 1003,
        description: "Allow viewing project detail",
        key: "property-management.view.project-detail",
      },
      {
        name: "View Building Detail",
        code: 1004,
        description: "Allow viewing building detail",
        key: "property-management.view.building-detail",
      },
      {
        name: "View Floor Detail",
        code: 1005,
        description: "Allow viewing floor detail",
        key: "property-management.view.floor-detail",
      },
      {
        name: "View Unit Detail",
        code: 1006,
        description: "Allow viewing unit detail",
        key: "property-management.view.unit-detail",
      },

      {
        name: "List Projects",
        code: 1101,
        description: "Allow listing projects",
        key: "property-management.project.list",
      },
      {
        name: "Read Project",
        code: 1102,
        description: "Allow reading project",
        key: "property-management.project.read",
      },
      {
        name: "Create Project",
        code: 1103,
        description: "Allow creating project",
        key: "property-management.project.create",
      },
      {
        name: "Update Project",
        code: 1104,
        description: "Allow updating project",
        key: "property-management.project.update",
      },
      {
        name: "Delete Project",
        code: 1105,
        description: "Allow deleting project",
        key: "property-management.project.delete",
      },

      {
        name: "List Buildings",
        code: 1201,
        description: "Allow listing buildings",
        key: "property-management.building.list",
      },
      {
        name: "Read Building",
        code: 1202,
        description: "Allow reading building",
        key: "property-management.building.read",
      },
      {
        name: "Create Building",
        code: 1203,
        description: "Allow creating building",
        key: "property-management.building.create",
      },
      {
        name: "Update Building",
        code: 1204,
        description: "Allow updating building",
        key: "property-management.building.update",
      },
      {
        name: "Delete Building",
        code: 1205,
        description: "Allow deleting building",
        key: "property-management.building.delete",
      },

      {
        name: "List Floors",
        code: 1301,
        description: "Allow listing floors",
        key: "property-management.floor.list",
      },
      {
        name: "Read Floor",
        code: 1302,
        description: "Allow reading floor",
        key: "property-management.floor.read",
      },
      {
        name: "Create Floor",
        code: 1303,
        description: "Allow creating floor",
        key: "property-management.floor.create",
      },
      {
        name: "Update Floor",
        code: 1304,
        description: "Allow updating floor",
        key: "property-management.floor.update",
      },
      {
        name: "Delete Floor",
        code: 1305,
        description: "Allow deleting floor",
        key: "property-management.floor.delete",
      },
      {
        name: "Save Floor Layout",
        code: 1306,
        description: "Allow saving floor layout",
        key: "property-management.floor.save-layout",
      },

      {
        name: "List Units",
        code: 1401,
        description: "Allow listing units",
        key: "property-management.unit.list",
      },
      {
        name: "Read Unit",
        code: 1402,
        description: "Allow reading unit",
        key: "property-management.unit.read",
      },
      {
        name: "Create Unit",
        code: 1403,
        description: "Allow creating unit",
        key: "property-management.unit.create",
      },
      {
        name: "Update Unit",
        code: 1404,
        description: "Allow updating unit",
        key: "property-management.unit.update",
      },
      {
        name: "Delete Unit",
        code: 1405,
        description: "Allow deleting unit",
        key: "property-management.unit.delete",
      },
      {
        name: "Toggle Unit Status",
        code: 1406,
        description: "Allow toggling unit status",
        key: "property-management.unit.toggle-status",
      },

      {
        name: "List Facilities",
        code: 1501,
        description: "Allow listing facilities",
        key: "property-management.facility.list",
      },
      {
        name: "Read Facility",
        code: 1502,
        description: "Allow reading facility",
        key: "property-management.facility.read",
      },
      {
        name: "Create Facility",
        code: 1503,
        description: "Allow creating facility",
        key: "property-management.facility.create",
      },
      {
        name: "Update Facility",
        code: 1504,
        description: "Allow updating facility",
        key: "property-management.facility.update",
      },
      {
        name: "Delete Facility",
        code: 1505,
        description: "Allow deleting facility",
        key: "property-management.facility.delete",
      },

      {
        name: "List Countries",
        code: 1601,
        description: "Allow listing countries",
        key: "property-management.geo.country.list",
      },
      {
        name: "Read Country",
        code: 1602,
        description: "Allow reading country",
        key: "property-management.geo.country.read",
      },
      {
        name: "Create Country",
        code: 1603,
        description: "Allow creating country",
        key: "property-management.geo.country.create",
      },
      {
        name: "Update Country",
        code: 1604,
        description: "Allow updating country",
        key: "property-management.geo.country.update",
      },
      {
        name: "Delete Country",
        code: 1605,
        description: "Allow deleting country",
        key: "property-management.geo.country.delete",
      },

      {
        name: "List Cities",
        code: 1701,
        description: "Allow listing cities",
        key: "property-management.geo.city.list",
      },
      {
        name: "Read City",
        code: 1702,
        description: "Allow reading city",
        key: "property-management.geo.city.read",
      },
      {
        name: "Create City",
        code: 1703,
        description: "Allow creating city",
        key: "property-management.geo.city.create",
      },
      {
        name: "Update City",
        code: 1704,
        description: "Allow updating city",
        key: "property-management.geo.city.update",
      },
      {
        name: "Delete City",
        code: 1705,
        description: "Allow deleting city",
        key: "property-management.geo.city.delete",
      },

      {
        name: "List Unit Types",
        code: 1801,
        description: "Allow listing unit types",
        key: "property-management.settings.unit-type.list",
      },
      {
        name: "Create Unit Type",
        code: 1802,
        description: "Allow creating unit type",
        key: "property-management.settings.unit-type.create",
      },
      {
        name: "Update Unit Type",
        code: 1803,
        description: "Allow updating unit type",
        key: "property-management.settings.unit-type.update",
      },
      {
        name: "Delete Unit Type",
        code: 1804,
        description: "Allow deleting unit type",
        key: "property-management.settings.unit-type.delete",
      },

      {
        name: "List Document Types",
        code: 1901,
        description: "Allow listing document types",
        key: "property-management.settings.document-type.list",
      },
      {
        name: "Create Document Type",
        code: 1902,
        description: "Allow creating document type",
        key: "property-management.settings.document-type.create",
      },
      {
        name: "Update Document Type",
        code: 1903,
        description: "Allow updating document type",
        key: "property-management.settings.document-type.update",
      },
      {
        name: "Delete Document Type",
        code: 1904,
        description: "Allow deleting document type",
        key: "property-management.settings.document-type.delete",
      },

      {
        name: "List Unit Images",
        code: 2001,
        description: "Allow listing unit images",
        key: "property-management.unit-image.list",
      },
      {
        name: "Create Unit Image",
        code: 2002,
        description: "Allow creating unit image",
        key: "property-management.unit-image.create",
      },
      {
        name: "Update Unit Image",
        code: 2003,
        description: "Allow updating unit image",
        key: "property-management.unit-image.update",
      },
      {
        name: "Delete Unit Image",
        code: 2004,
        description: "Allow deleting unit image",
        key: "property-management.unit-image.delete",
      },

      {
        name: "List Project Documents",
        code: 2101,
        description: "Allow listing project documents",
        key: "property-management.documents.project.list",
      },
      {
        name: "Upload Project Document",
        code: 2102,
        description: "Allow uploading project document",
        key: "property-management.documents.project.upload",
      },
      {
        name: "Delete Project Document",
        code: 2103,
        description: "Allow deleting project document",
        key: "property-management.documents.project.delete",
      },
      {
        name: "List Building Documents",
        code: 2110,
        description: "Allow listing building documents",
        key: "property-management.documents.building.list",
      },
      {
        name: "Upload Building Document",
        code: 2111,
        description: "Allow uploading building documents",
        key: "property-management.documents.building.upload",
      },
      {
        name: "Delete Building Document",
        code: 2112,
        description: "Allow deleting building documents",
        key: "property-management.documents.building.delete",
      },
      {
        name: "List Floor Documents",
        code: 2120,
        description: "Allow listing floor documents",
        key: "property-management.documents.floor.list",
      },
      {
        name: "Upload Floor Document",
        code: 2121,
        description: "Allow uploading floor documents",
        key: "property-management.documents.floor.upload",
      },
      {
        name: "Delete Floor Document",
        code: 2122,
        description: "Allow deleting floor documents",
        key: "property-management.documents.floor.delete",
      },
      {
        name: "List Unit Documents",
        code: 2130,
        description: "Allow listing unit documents",
        key: "property-management.documents.unit.list",
      },
      {
        name: "Upload Unit Document",
        code: 2131,
        description: "Allow uploading unit documents",
        key: "property-management.documents.unit.upload",
      },
      {
        name: "Delete Unit Document",
        code: 2132,
        description: "Allow deleting unit documents",
        key: "property-management.documents.unit.delete",
      },
    ] as const,
  },

  {
    id: "bookings",
    name: "Booking & Reservation",
    permissions: [
      {
        name: "View Customer Bookings",
        code: 3001,
        description: "Allow viewing customer bookings",
        key: "bookings.view.customer-bookings",
      },
      {
        name: "List Reservations",
        code: 3002,
        description: "Allow listing reservations",
        key: "bookings.reservation.list",
      },
      {
        name: "Read Reservation",
        code: 3003,
        description: "Allow reading reservation",
        key: "bookings.reservation.read",
      },
      {
        name: "Update Reservation Status",
        code: 3004,
        description: "Allow updating reservation status",
        key: "bookings.reservation.update-status",
      },
      {
        name: "List Guests",
        code: 3005,
        description: "Allow listing guests",
        key: "bookings.guest.list",
      },
      {
        name: "List Rates",
        code: 3006,
        description: "Allow listing rates",
        key: "bookings.rate.list",
      },
      {
        name: "List Blackouts",
        code: 3007,
        description: "Allow listing blackout periods",
        key: "bookings.blackout.list",
      },
      {
        name: "List Facility Reservations",
        code: 3008,
        description: "Allow listing facility reservations",
        key: "bookings.facility-reservation.list",
      },
      {
        name: "Update Facility Reservation Status",
        code: 3009,
        description: "Allow updating facility reservation status",
        key: "bookings.facility-reservation.update-status",
      },
      {
        name: "Create Customer Booking",
        code: 3010,
        description: "Allow creating customer bookings",
        key: "bookings.customer-booking.create",
      },
      {
        name: "List Customer Bookings",
        code: 3011,
        description: "Allow listing customer bookings",
        key: "bookings.customer-booking.list",
      },
      {
        name: "Read Customer Booking",
        code: 3012,
        description: "Allow reading customer bookings",
        key: "bookings.customer-booking.read",
      },
      {
        name: "Update Customer Booking",
        code: 3013,
        description: "Allow updating customer bookings",
        key: "bookings.customer-booking.update",
      },
      {
        name: "Cancel Customer Booking",
        code: 3014,
        description: "Allow cancelling customer bookings",
        key: "bookings.customer-booking.cancel",
      },
      {
        name: "Page Customer Bookings",
        code: 3015,
        description: "Allow paging customer bookings",
        key: "bookings.customer-booking.page",
      },
      {
        name: "Update Customer Booking Status",
        code: 3016,
        description: "Allow updating customer booking status",
        key: "bookings.customer-booking.update-status",
      },
    ] as const,
  },

  {
    id: "users",
    name: "Users",
    permissions: [
      {
        name: "View Users",
        code: 9101,
        description: "Allow opening the Users / tenants workspace",
        key: "users.view.placeholder",
      },
      {
        name: "View Customer List",
        code: 9102,
        description: "Allow viewing customer list",
        key: "tenants.view.customer-list",
      },
      {
        name: "View Customer Detail",
        code: 9103,
        description: "Allow viewing customer detail",
        key: "tenants.view.customer-detail",
      },
      {
        name: "View Lease Create",
        code: 9104,
        description: "Allow access to lease creation flow",
        key: "tenants.view.lease-create",
      },
      {
        name: "View Lease Edit",
        code: 9105,
        description: "Allow access to lease edit flow",
        key: "tenants.view.lease-edit",
      },
      {
        name: "View Lease Preview",
        code: 9106,
        description: "Allow previewing leases",
        key: "tenants.view.lease-preview",
      },
      {
        name: "Page Customers",
        code: 9107,
        description: "Allow paging customer lists",
        key: "tenants.customer.page",
      },
      {
        name: "Read Customer",
        code: 9108,
        description: "Allow reading customer records",
        key: "tenants.customer.read",
      },
      {
        name: "Create Customer",
        code: 9109,
        description: "Allow creating customer",
        key: "tenants.customer.create",
      },
      {
        name: "Update Customer",
        code: 9110,
        description: "Allow updating customer",
        key: "tenants.customer.update",
      },
      {
        name: "Delete Customer",
        code: 9111,
        description: "Allow deleting customer",
        key: "tenants.customer.delete",
      },
      {
        name: "Create Contract",
        code: 9112,
        description: "Allow creating contracts",
        key: "tenants.contract.create",
      },
      {
        name: "Read Contract",
        code: 9113,
        description: "Allow reading contracts",
        key: "tenants.contract.read",
      },
      {
        name: "Update Contract",
        code: 9114,
        description: "Allow updating contracts",
        key: "tenants.contract.update",
      },
      {
        name: "Update Contract Status",
        code: 9115,
        description: "Allow updating contract status",
        key: "tenants.contract.update-status",
      },
      {
        name: "Page Contracts",
        code: 9116,
        description: "Allow paging contracts",
        key: "tenants.contract.page",
      },
      {
        name: "Export Contract PDF",
        code: 9117,
        description: "Allow exporting contracts as PDF",
        key: "tenants.contract.export-pdf",
      },
      {
        name: "List Occupancy",
        code: 9118,
        description: "Allow listing occupancy rows",
        key: "tenants.occupancy.list",
      },
      {
        name: "Create Occupancy",
        code: 9119,
        description: "Allow creating occupancy",
        key: "tenants.occupancy.create",
      },
      {
        name: "Delete Occupancy",
        code: 9120,
        description: "Allow deleting occupancy",
        key: "tenants.occupancy.delete",
      },
      {
        name: "Search Property Units",
        code: 9121,
        description: "Allow searching property units",
        key: "tenants.prty-unit.search",
      },
    ] as const,
  },

  {
    id: "maintenance",
    name: "Maintenance & Service",
    permissions: [
      {
        name: "View Maintenance Inbox",
        code: 5001,
        description: "Allow viewing ticket inbox",
        key: "maintenance.view.inbox",
      },
      {
        name: "View Ticket Detail",
        code: 5003,
        description: "Allow viewing ticket detail",
        key: "maintenance.view.ticket-detail",
      },
      {
        name: "View Maintenance Units",
        code: 5004,
        description: "Allow viewing maintenance units view",
        key: "maintenance.view.units",
      },
      {
        name: "List Tickets",
        code: 5005,
        description: "Allow listing tickets",
        key: "maintenance.ticket.list",
      },
      {
        name: "Read Ticket",
        code: 5006,
        description: "Allow reading tickets",
        key: "maintenance.ticket.read",
      },
      {
        name: "Create Maintenance Request",
        code: 5008,
        description:
          "Create new maintenance tickets from the admin maintenance module (New request).",
        key: "maintenance.ticket.create",
      },
      {
        name: "Update Ticket Status",
        code: 5002,
        description: "Allow updating ticket status",
        key: "maintenance.ticket.update-status",
      },
      {
        name: "Read Property Unit",
        code: 5007,
        description: "Allow reading property unit via maintenance",
        key: "maintenance.property-unit.read",
      },
    ] as const,
  },

  {
    id: "communications",
    name: "Communication & Notification",
    permissions: [
      {
        name: "View Announcements",
        code: 6001,
        description: "Allow viewing announcements",
        key: "communications.view.announcements",
      },
      {
        name: "View Chats",
        code: 6003,
        description: "Allow viewing chat list",
        key: "communications.view.chats",
      },
      {
        name: "View Chat Thread",
        code: 6004,
        description: "Allow viewing a chat thread",
        key: "communications.view.chat-thread",
      },
      {
        name: "Page Announcements",
        code: 6005,
        description: "Allow paging announcements",
        key: "communications.announcement.page",
      },
      {
        name: "Read Announcement",
        code: 6006,
        description: "Allow reading announcements",
        key: "communications.announcement.read",
      },
      {
        name: "Create Announcement",
        code: 6002,
        description: "Allow creating announcement",
        key: "communications.announcement.create",
      },
      {
        name: "Update Announcement",
        code: 6007,
        description: "Allow updating announcements",
        key: "communications.announcement.update",
      },
      {
        name: "Delete Announcement",
        code: 6008,
        description: "Allow deleting announcements",
        key: "communications.announcement.delete",
      },
      {
        name: "List Support Chat Conversations",
        code: 6009,
        description: "Allow listing support chat conversations",
        key: "communications.support-chat.conversation.list",
      },
      {
        name: "List Support Chat Messages",
        code: 6010,
        description: "Allow listing support chat messages",
        key: "communications.support-chat.message.list",
      },
      {
        name: "Send Support Chat Message",
        code: 6011,
        description: "Allow sending support chat messages",
        key: "communications.support-chat.message.send",
      },
      {
        name: "Edit Support Chat Message",
        code: 6012,
        description: "Allow editing support chat messages",
        key: "communications.support-chat.message.edit",
      },
      {
        name: "Delete Support Chat Message",
        code: 6013,
        description: "Allow deleting support chat messages",
        key: "communications.support-chat.message.delete",
      },
    ] as const,
  },

  {
    id: "analytics",
    name: "Analytics & Reporting",
    permissions: [
      {
        name: "View Overview",
        code: 7001,
        description: "Allow viewing analytics overview",
        key: "analytics.view.overview",
      },
      {
        name: "View Revenue Analytics",
        code: 7003,
        description: "Allow viewing revenue analytics",
        key: "analytics.view.revenue",
      },
      {
        name: "View Booking Analytics",
        code: 7004,
        description: "Allow viewing booking analytics",
        key: "analytics.view.bookings",
      },
      {
        name: "View Reports",
        code: 7005,
        description: "Allow viewing reports",
        key: "analytics.view.reports",
      },
      {
        name: "Read Dashboard Data",
        code: 7006,
        description: "Allow reading dashboard data",
        key: "analytics.data.dashboard",
      },
      {
        name: "Read Overview Data",
        code: 7007,
        description: "Allow reading overview aggregates",
        key: "analytics.data.overview",
      },
      {
        name: "Export Report",
        code: 7002,
        description: "Allow exporting reports",
        key: "analytics.report.export",
      },
    ] as const,
  },

  {
    id: "billing",
    name: "Billing & Payment",
    permissions: [
      {
        name: "List Invoices",
        code: 8001,
        description: "Allow listing invoices",
        key: "billing.invoice.list",
      },
      {
        name: "Update Invoice Status",
        code: 8002,
        description: "Allow updating invoice status",
        key: "billing.invoice.update-status",
      },
      {
        name: "Read Invoice PDF",
        code: 8003,
        description: "Allow reading invoice PDFs",
        key: "billing.invoice.read-pdf",
      },
      {
        name: "Update Receipt",
        code: 8004,
        description: "Allow editing receipt snapshots",
        key: "billing.receipt.update",
      },
      {
        name: "Edit Paid Invoices",
        code: 8005,
        description: "Allow editing invoices that are already marked as PAID",
        key: "billing.invoice.edit-paid",
      },
      {
        name: "Sign Approved By",
        code: 8006,
        description: "Allow signing or clearing the Approved by e-sign on invoices",
        key: "billing.invoice.sign-approved-by",
      },
      {
        name: "Run Summary Receipt Report",
        code: 8007,
        description: "Allow opening Reports and running the summary receipt report",
        key: "billing.report.summary-receipt",
      },
    ] as const,
  },

  {
    id: "documents",
    name: "Documents",
    permissions: [
      {
        name: "View Document Management",
        code: 9005,
        description: "Allow viewing document management",
        key: "documents.view.management",
      },
      {
        name: "Upload File",
        code: 9001,
        description: "Allow uploading files",
        key: "documents.file.upload",
      },
      {
        name: "List Document Types",
        code: 9002,
        description: "Allow listing document types",
        key: "documents.settings.document-type.list",
      },
      {
        name: "Create Document Type",
        code: 9006,
        description: "Allow creating document types",
        key: "documents.settings.document-type.create",
      },
      {
        name: "Update Document Type",
        code: 9007,
        description: "Allow updating document types",
        key: "documents.settings.document-type.update",
      },
      {
        name: "Delete Document Type",
        code: 9008,
        description: "Allow deleting document types",
        key: "documents.settings.document-type.delete",
      },
    ] as const,
  },

  {
    id: "organizations",
    name: "Organizations",
    permissions: [
      {
        name: "View Organizations",
        code: 9201,
        description: "Allow viewing organizations placeholder",
        key: "organizations.view.placeholder",
      },
      {
        name: "Page Organizations",
        code: 9220,
        description: "Allow paging organizations (pageable)",
        key: "organizations.organization.page",
      },
      {
        name: "Read Organization",
        code: 9221,
        description: "Allow reading an organization",
        key: "organizations.organization.read",
      },
      {
        name: "Read Organization By Code",
        code: 9222,
        description: "Allow resolving organization by code",
        key: "organizations.organization.read-by-code",
      },
      {
        name: "List All Organizations",
        code: 9223,
        description: "Allow full organization list endpoint",
        key: "organizations.organization.list-all",
      },
      {
        name: "Create Organization",
        code: 9224,
        description: "Allow creating organizations",
        key: "organizations.organization.create",
      },
      {
        name: "Update Organization",
        code: 9225,
        description: "Allow updating organizations",
        key: "organizations.organization.update",
      },
      {
        name: "Delete Organization",
        code: 9226,
        description: "Allow deleting organizations",
        key: "organizations.organization.delete",
      },
    ] as const,
  },

  {
    id: "integrations",
    name: "Integration & API",
    permissions: [
      {
        name: "View Integrations",
        code: 9251,
        description: "Allow viewing integrations and API surfaces",
        key: "integrations.view.placeholder",
      },
      {
        name: "Manage API Clients",
        code: 9252,
        description: "Allow managing API clients and credentials",
        key: "integrations.api-client.manage",
      },
      {
        name: "Manage Webhooks",
        code: 9253,
        description: "Allow managing webhooks and integration callbacks",
        key: "integrations.webhook.manage",
      },
    ] as const,
  },

  {
    id: "service-offer",
    name: "Services",
    permissions: [
      {
        name: "View Services",
        code: 9301,
        description: "Allow viewing services placeholder",
        key: "service-offer.view.placeholder",
      },
      {
        name: "List Service Offers",
        code: 9302,
        description: "Allow listing service offers (pageable)",
        key: "service-offer.service-offer.list",
      },
      {
        name: "Read Service Offer",
        code: 9303,
        description: "Allow reading a service offer",
        key: "service-offer.service-offer.read",
      },
      {
        name: "Create Service Offer",
        code: 9304,
        description: "Allow creating service offers",
        key: "service-offer.service-offer.create",
      },
      {
        name: "Update Service Offer",
        code: 9305,
        description: "Allow updating service offers",
        key: "service-offer.service-offer.update",
      },
      {
        name: "Delete Service Offer",
        code: 9306,
        description: "Allow deleting service offers",
        key: "service-offer.service-offer.delete",
      },
      {
        name: "Download Service Offer Agreement",
        code: 9307,
        description: "Allow downloading agreement file bytes",
        key: "service-offer.service-offer.download-agreement",
      },
      {
        name: "Download Linked Service Offer File",
        code: 9308,
        description: "Allow downloading linked document bytes",
        key: "service-offer.service-offer.download-linked",
      },
    ] as const,
  },

  {
    id: "additional-form",
    name: "Additional Form",
    permissions: [
      {
        name: "View Additional Form",
        code: 9401,
        description: "Allow viewing additional forms placeholder",
        key: "additional-form.view.placeholder",
      },
      {
        name: "Page Form Definitions",
        code: 9440,
        description: "Allow paging frm form definitions",
        key: "additional-form.form.page",
      },
      {
        name: "Read Form Definition",
        code: 9441,
        description: "Allow reading a form definition",
        key: "additional-form.form.read",
      },
      {
        name: "Create Form Definition",
        code: 9442,
        description: "Allow creating form definitions",
        key: "additional-form.form.create",
      },
      {
        name: "Update Form Definition",
        code: 9443,
        description: "Allow updating form definitions",
        key: "additional-form.form.update",
      },
      {
        name: "Delete Form Definition",
        code: 9444,
        description: "Allow deleting form definitions",
        key: "additional-form.form.delete",
      },
    ] as const,
  },

  {
    id: "user-access-control",
    name: "User Access Control",
    permissions: [
      {
        name: "View User Access Control",
        code: 9501,
        description: "Allow viewing user access control",
        key: "user-access-control.view.placeholder",
      },
    ] as const,
  },

  {
    id: "contract-agreement",
    name: "Contracts & Agreements",
    permissions: [
      {
        name: "View Contracts & Agreements",
        code: 9601,
        description: "Allow viewing contracts module",
        key: "contract-agreement.view.module",
      },
      {
        name: "List Service Contracts",
        code: 9602,
        description: "Allow listing service contracts",
        key: "contract-agreement.service-contract.list",
      },
      {
        name: "Read Service Contract",
        code: 9603,
        description: "Allow reading service contracts",
        key: "contract-agreement.service-contract.read",
      },
      {
        name: "Create Service Contract",
        code: 9604,
        description: "Allow creating service contracts",
        key: "contract-agreement.service-contract.create",
      },
      {
        name: "Update Service Contract",
        code: 9605,
        description: "Allow updating service contracts",
        key: "contract-agreement.service-contract.update",
      },
      {
        name: "Delete Service Contract",
        code: 9606,
        description: "Allow deleting service contracts",
        key: "contract-agreement.service-contract.delete",
      },
      {
        name: "Duplicate Service Contract",
        code: 9607,
        description: "Allow duplicating service contracts",
        key: "contract-agreement.service-contract.duplicate",
      },
    ] as const,
  },

  {
    id: "holding-deposit-agreement",
    name: "Holding Deposit Agreements",
    permissions: [
      {
        name: "View Holding Deposit Agreements",
        code: 9651,
        description: "Allow viewing holding deposit agreements module",
        key: "holding-deposit-agreement.view.module",
      },
      {
        name: "Manage Holding Deposit Agreements",
        code: 9652,
        description: "Allow full holding deposit agreement workflows",
        key: "holding-deposit-agreement.agreement.manage",
      },
      {
        name: "List Holding Deposit Agreements",
        code: 9653,
        description: "Allow listing holding deposit agreements",
        key: "holding-deposit-agreement.agreement.list",
      },
      {
        name: "Read Holding Deposit Agreement",
        code: 9654,
        description: "Allow reading holding deposit agreements",
        key: "holding-deposit-agreement.agreement.read",
      },
      {
        name: "Create Holding Deposit Agreement",
        code: 9655,
        description: "Allow creating holding deposit agreements",
        key: "holding-deposit-agreement.agreement.create",
      },
      {
        name: "Update Holding Deposit Agreement",
        code: 9656,
        description: "Allow updating holding deposit agreements",
        key: "holding-deposit-agreement.agreement.update",
      },
      {
        name: "Submit Holding Deposit Agreement",
        code: 9657,
        description: "Allow submitting holding deposit agreements",
        key: "holding-deposit-agreement.agreement.submit",
      },
      {
        name: "Create Holding Deposit Extension",
        code: 9658,
        description: "Allow creating holding deposit extensions",
        key: "holding-deposit-agreement.agreement.extension.create",
      },
    ] as const,
  },

  {
    id: "rental-service",
    name: "Rental Service",
    permissions: [
      {
        name: "View Rental Service",
        code: 9701,
        description: "Allow viewing rental service module",
        key: "rental-service.view.module",
      },
      {
        name: "List Rental Contracts",
        code: 9702,
        description: "Allow listing rental contracts",
        key: "rental-service.rental-contract.list",
      },
      {
        name: "Read Rental Contract",
        code: 9703,
        description: "Allow reading rental contracts",
        key: "rental-service.rental-contract.read",
      },
      {
        name: "Create Rental Contract",
        code: 9704,
        description: "Allow creating rental contracts",
        key: "rental-service.rental-contract.create",
      },
      {
        name: "Update Rental Contract",
        code: 9705,
        description: "Allow updating rental contracts",
        key: "rental-service.rental-contract.update",
      },
      {
        name: "Delete Rental Contract",
        code: 9706,
        description: "Allow deleting rental contracts",
        key: "rental-service.rental-contract.delete",
      },
      {
        name: "Duplicate Rental Contract",
        code: 9707,
        description: "Allow duplicating rental contracts",
        key: "rental-service.rental-contract.duplicate",
      },
    ] as const,
  },
  {
    id: "super",
    name: "Super",
    permissions: [
      {
        name: "Force Issued Invoice",
        code: 9801,
        description:
          "Allow issuing a tax invoice even when the company stamp or e-sign is missing",
        key: "billing.invoice.force-issue",
      },
      {
        name: "Force Issued Receipt",
        code: 9802,
        description:
          "Allow issuing a receipt even when the company stamp or e-sign is missing",
        key: "billing.receipt.force-issue",
      },
    ] as const,
  },

] as const;

export type PermissionDomainEntry = (typeof PERMISSION_DOMAINS)[number];

export function getPermissionDomainById(
  domainId: string,
): PermissionDomainEntry | undefined {
  return PERMISSION_DOMAINS.find((d) => d.id === domainId);
}

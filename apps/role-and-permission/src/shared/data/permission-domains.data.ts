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
    ] as const,
  },

  {
    id: "tenants",
    name: "Tenant & Customer",
    permissions: [
      {
        name: "View Customer List",
        code: 4001,
        description: "Allow viewing customer list",
        key: "tenants.view.customer-list",
      },
      {
        name: "Create Customer",
        code: 4002,
        description: "Allow creating customer",
        key: "tenants.customer.create",
      },
      {
        name: "Update Customer",
        code: 4003,
        description: "Allow updating customer",
        key: "tenants.customer.update",
      },
      {
        name: "Delete Customer",
        code: 4004,
        description: "Allow deleting customer",
        key: "tenants.customer.delete",
      },
    ] as const,
  },

  {
    id: "maintenance",
    name: "Maintenance & Service",
    permissions: [
      {
        name: "View Ticket Inbox",
        code: 5001,
        description: "Allow viewing ticket inbox",
        key: "maintenance.view.inbox",
      },
      {
        name: "Update Ticket Status",
        code: 5002,
        description: "Allow updating ticket status",
        key: "maintenance.ticket.update-status",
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
        name: "Create Announcement",
        code: 6002,
        description: "Allow creating announcement",
        key: "communications.announcement.create",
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
    ] as const,
  },

  {
    id: "documents",
    name: "Documents",
    permissions: [
      {
        name: "Upload File",
        code: 9001,
        description: "Allow uploading files",
        key: "documents.file.upload",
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

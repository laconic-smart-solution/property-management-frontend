/**
 * Lily RBAC codes (`lily-backend/src/main/resources/seed/permissions.json`) for Maintenance & Service.
 */
export const MAINT_PERM = {
  viewInbox: "maintenance.view.inbox",
  viewTicketDetail: "maintenance.view.ticket-detail",
  viewUnits: "maintenance.view.units",
  ticketList: "maintenance.ticket.list",
  ticketRead: "maintenance.ticket.read",
  ticketCreate: "maintenance.ticket.create",
  ticketUpdateStatus: "maintenance.ticket.update-status",
  propertyUnitRead: "maintenance.property-unit.read",
} as const;

/** Property module: optional link from maintenance units table footer. */
export const PRTY_PERM_VIEW_HIERARCHY =
  "property-management.view.hierarchy" as const;

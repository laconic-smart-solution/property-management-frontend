/**
 * Lily RBAC permission `code` strings (see `lily-backend/src/main/resources/seed/permissions.json`).
 */
export const PRTY_PERM = {
  viewHierarchy: "property-management.view.hierarchy",
  projectCreate: "property-management.project.create",
  projectUpdate: "property-management.project.update",
  projectDelete: "property-management.project.delete",
  buildingCreate: "property-management.building.create",
  buildingUpdate: "property-management.building.update",
  buildingDelete: "property-management.building.delete",
  floorCreate: "property-management.floor.create",
  floorUpdate: "property-management.floor.update",
  floorDelete: "property-management.floor.delete",
  unitUpdate: "property-management.unit.update",
  unitDelete: "property-management.unit.delete",
  unitToggleStatus: "property-management.unit.toggle-status",
  geoCountryCreate: "property-management.geo.country.create",
  geoCountryList: "property-management.geo.country.list",
  geoCityCreate: "property-management.geo.city.create",
  geoCityList: "property-management.geo.city.list",
} as const;

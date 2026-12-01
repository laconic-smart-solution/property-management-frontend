/**
 * Property module shared layer (lumi-skin-style): api → services → queries.
 * Not wired to pages yet — import hooks/services when binding to UI.
 */

export { extractApiErrorMessage } from "@property-management/shared/api/extract-api-error-message";
export { prtyClient, setPrtyAuthToken } from "@property-management/shared/api/prty-client";
export { PrtyQueryProvider } from "@property-management/shared/providers/PrtyQueryProvider";
export { prtyKeys } from "@property-management/shared/queries/prty.query-keys";
export * from "@property-management/shared/queries/prty-building.query";
export * from "@property-management/shared/queries/prty-facility.query";
export * from "@property-management/shared/queries/prty-floor.query";
export * from "@property-management/shared/queries/prty-geo.query";
export * from "@property-management/shared/queries/prty-info.query";
export * from "@property-management/shared/queries/prty-project.query";
export * from "@property-management/shared/queries/prty-unit.query";
export * from "@property-management/shared/queries/prty-day-pass-package.query";
export * from "@property-management/shared/services/prty-building.service";
export * from "@property-management/shared/services/prty-day-pass-package.service";
export * from "@property-management/shared/services/prty-city.service";
export * from "@property-management/shared/services/prty-country.service";
export * from "@property-management/shared/services/prty-facility.service";
export * from "@property-management/shared/services/prty-floor.service";
export * from "@property-management/shared/services/prty-info.service";
export * from "@property-management/shared/services/prty-project.service";
export * from "@property-management/shared/services/prty-unit.service";
export type * from "@property-management/shared/types/prty-api.types";

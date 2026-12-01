/** Mirrors OpenAPI `api-docs.json` — `/api/prty/v1` (prty-* schemas). */

export type ApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

export type ProjectStatusDto = "ACTIVE" | "MAINTENANCE" | "CLOSED";
export type BuildingStatusDto = "ACTIVE" | "CLOSED";
export type FloorStatusDto = "ACTIVE" | "RESTRICTED" | "CLOSED";
export type UnitTypeDto =
  | "HOT_DESK"
  | "DEDICATED_DESK"
  | "MEETING_ROOM"
  | "PRIVATE_OFFICE"
  | "EVENT_SPACE"
  | "PHONE_BOOTH";
export type UnitCategoryDto = "WORK" | "MEETING" | "EVENT" | "SUPPORT";
export type UnitStatusDto =
  | "AVAILABLE"
  | "ON_HOLD"
  | "OCCUPIED"
  | "MAINTENANCE"
  | "DISABLED";
export type FacilityTypeDto = "GYM" | "PARKING" | "POOL" | "MEETING_ROOM";
export type FacilityStatusDto = "ACTIVE" | "MAINTENANCE" | "CLOSED";

export type PrtyCountryDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  name?: string;
};

export type PrtyCityDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  countryId?: number;
  countryName?: string;
  name?: string;
};

export type PrtyProjectDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  cityId?: number;
  cityName?: string;
  name?: string;
  timezone?: string;
  status?: ProjectStatusDto;
};

export type UnitSummaryDto = {
  id?: number;
  name?: string;
};

export type FloorSummaryDto = {
  id?: number;
  name?: string;
  units?: UnitSummaryDto[];
};

export type BuildingSummaryDto = {
  id?: number;
  name?: string;
  floors?: FloorSummaryDto[];
};

export type PrtyProjectSummaryDto = {
  id?: number;
  name?: string;
  buildings?: BuildingSummaryDto[];
};

export type PrtyBuildingDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  projectId?: number;
  projectName?: string;
  code?: string;
  name?: string;
  addressLine1?: string;
  addressLine2?: string;
  totalAreaSqm?: number;
  status?: BuildingStatusDto;
  totalFloorCount?: number;
  totalUnitCount?: number;
};

export type PrtyFloorDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  buildingId?: number;
  buildingCode?: string;
  floorNumber?: number;
  displayName?: string;
  layout?: string;
  totalAreaSqm?: number;
  width?: number;
  length?: number;
  status?: FloorStatusDto;
  totalUnitCount?: number;
};

export type PrtyUnitDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  floorId?: number;
  floorDisplayName?: string;
  unitTypeId?: number;
  code?: string;
  name?: string;
  layout?: string;
  /** Legacy responses may still include category/type. */
  type?: UnitTypeDto;
  category?: UnitCategoryDto;
  capacity?: number;
  totalAreaSqm?: number;
  pricePerMinute?: number;
  /** Promotional rate per minute (same unit as {@link pricePerMinute}). */
  promoPrice?: number | null;
  /** Lease-style rental pricing (THB). */
  pricePerMonth?: number | null;
  pricePerYear?: number | null;
  pricePerDay?: number | null;
  depositPricePerDay?: number | null;
  minimumReservationTimeHours?: number;
  availableFromTime?: string;
  availableToTime?: string;
  reservable?: boolean;
  bookable?: boolean;
  needApproval?: boolean;
  /** Mutually exclusive with {@link bookable} in normal use; persisted by API. */
  rentable?: boolean;
  /** Multiple concurrent lease-style holds/contracts on one physical unit. */
  virtualOffice?: boolean;
  virtualOfficeMaxSlots?: number | null;
  /** Active holds + active rental contracts (read-only). */
  virtualOfficeOccupiedSlots?: number | null;
  virtualOfficeAvailableSlots?: number | null;
  /** When true, this unit represents a facility area (vs standard bookable/rentable space). */
  facility?: boolean;
  isDayPass?: boolean | null;
  status?: UnitStatusDto;
};

export type PrtyUnitTypeDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  /** Display name / label for the unit type. */
  type?: string;
  color?: string;
};

export type PrtyUnitTypeCreateRequest = {
  type: string;
  color: string;
};

export type PrtyUnitTypeUpdateRequest = {
  type: string;
  color: string;
};

export type PrtyUnitTypeFilter = {
  type?: string;
  color?: string;
};

export type PrtyUnitTypePageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: PrtyUnitTypeFilter;
};

/** Code-value category used for configurable unit types (`/api/v1/code-value-types`). */
export const PRTY_CODE_VALUE_CATEGORY_UNIT_TYPE = "UNIT_TYPE" as const;

/** Code-value category for document types in the admin document manager upload flow. */
export const PRTY_CODE_VALUE_CATEGORY_DOCUMENT_TYPE = "DOCUMENT_TYPE" as const;

/** Same shape as {@link PrtyUnitTypeDto}; persisted with category {@link PRTY_CODE_VALUE_CATEGORY_DOCUMENT_TYPE}. */
export type PrtyDocumentTypeDto = PrtyUnitTypeDto;

export type PrtyDocumentTypeCreateRequest = PrtyUnitTypeCreateRequest;

export type PrtyDocumentTypeUpdateRequest = PrtyUnitTypeUpdateRequest;

export type PrtyDocumentTypeFilter = PrtyUnitTypeFilter;

export type PrtyDocumentTypePageRequest = PrtyUnitTypePageRequest;

export type CodeValueTypeDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number;
  category?: string;
  type?: string;
  color?: string;
};

export type CodeValueTypeFilter = {
  organizationId?: number;
  category?: string;
  type?: string;
  color?: string;
};

export type CodeValueTypePageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: CodeValueTypeFilter;
};

export type CodeValueTypeCreateRequest = {
  organizationId?: number;
  category: string;
  type: string;
  color?: string;
};

export type CodeValueTypeUpdateRequest = {
  organizationId?: number;
  category: string;
  type: string;
  color?: string;
};

export type PrtyFacilityDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  projectId?: number;
  projectName?: string;
  name?: string;
  type?: FacilityTypeDto;
  locationDescription?: string;
  capacity?: number;
  reservable?: boolean;
  operatingHours?: string;
  status?: FacilityStatusDto;
};

export type PrtyCountryCreateRequest = {
  name: string;
};

export type PrtyCountryUpdateRequest = {
  name: string;
};

export type PrtyCityCreateRequest = {
  countryId: number;
  name: string;
};

export type PrtyCityUpdateRequest = {
  countryId: number;
  name: string;
};

export type PrtyCityFilter = {
  countryId?: number;
  name?: string;
};

export type PrtyCityPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: PrtyCityFilter;
};

export type PrtyProjectCreateRequest = {
  cityId: number;
  name: string;
  timezone: string;
  status: ProjectStatusDto;
};

export type PrtyProjectUpdateRequest = {
  cityId: number;
  name: string;
  timezone: string;
  status: ProjectStatusDto;
};

export type PrtyProjectFilter = {
  cityId?: number;
  name?: string;
  timezone?: string;
  status?: ProjectStatusDto;
};

export type PrtyProjectPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: PrtyProjectFilter;
};

export type PrtyBuildingCreateRequest = {
  projectId: number;
  code: string;
  name: string;
  addressLine1?: string;
  addressLine2?: string;
  totalAreaSqm?: number;
  status: BuildingStatusDto;
};

export type PrtyBuildingUpdateRequest = {
  projectId: number;
  code: string;
  name: string;
  addressLine1?: string;
  addressLine2?: string;
  totalAreaSqm?: number;
  status: BuildingStatusDto;
};

export type PrtyFloorCreateRequest = {
  buildingId: number;
  floorNumber: number;
  displayName: string;
  layout?: string;
  totalAreaSqm?: number;
  width?: number;
  length?: number;
  status: FloorStatusDto;
};

export type PrtyFloorUpdateRequest = {
  buildingId: number;
  floorNumber: number;
  displayName: string;
  layout?: string;
  totalAreaSqm?: number;
  width?: number;
  length?: number;
  status: FloorStatusDto;
};

export type PrtyUnitCreateRequest = {
  floorId: number;
  unitTypeId: number;
  code: string;
  name: string;
  layout?: string;
  capacity?: number;
  totalAreaSqm?: number;
  pricePerMinute?: number;
  promoPrice?: number | null;
  pricePerMonth?: number | null;
  pricePerYear?: number | null;
  pricePerDay?: number | null;
  depositPricePerDay?: number | null;
  minimumReservationTimeHours?: number;
  availableFromTime?: string;
  availableToTime?: string;
  reservable: boolean;
  bookable: boolean;
  rentable: boolean;
  virtualOffice?: boolean;
  virtualOfficeMaxSlots?: number | null;
  needApproval: boolean;
  facility: boolean;
  isDayPass?: boolean;
  status: UnitStatusDto;
};

export type PrtyUnitUpdateRequest = {
  floorId: number;
  unitTypeId: number;
  code: string;
  name: string;
  layout?: string;
  capacity?: number;
  totalAreaSqm?: number;
  pricePerMinute?: number;
  promoPrice?: number | null;
  pricePerMonth?: number | null;
  pricePerYear?: number | null;
  pricePerDay?: number | null;
  depositPricePerDay?: number | null;
  minimumReservationTimeHours?: number;
  availableFromTime?: string;
  availableToTime?: string;
  reservable: boolean;
  bookable: boolean;
  rentable: boolean;
  virtualOffice?: boolean;
  virtualOfficeMaxSlots?: number | null;
  needApproval: boolean;
  facility: boolean;
  isDayPass?: boolean;
  status: UnitStatusDto;
};

/** OpenAPI name: `CreateRequest` (facility create). */
export type PrtyFacilityCreateRequest = {
  projectId: number;
  name: string;
  type: FacilityTypeDto;
  locationDescription?: string;
  capacity?: number;
  reservable: boolean;
  operatingHours?: string;
  status: FacilityStatusDto;
};

export type PrtyFacilityUpdateRequest = {
  projectId: number;
  name: string;
  type: FacilityTypeDto;
  locationDescription?: string;
  capacity?: number;
  reservable: boolean;
  operatingHours?: string;
  status: FacilityStatusDto;
};

export type PrtyInfoResponse = Record<string, string>;

/** Backend may populate `meta` on list/page responses (OpenAPI often shows `{}`). */
export type PrtyPageMeta = {
  totalElements?: number;
  totalPages?: number;
  pageNumber?: number;
  pageSize?: number;
  /** Spring-style aliases */
  number?: number;
  size?: number;
  [key: string]: unknown;
};

export type PrtyPageResult<T> = {
  data: T[];
  meta: PrtyPageMeta;
  /** Normalized total count when derivable from meta or heuristic */
  totalCount: number;
  totalPages: number;
};

export type PrtySortOrderDto = "ASC" | "DESC";

export type PrtyBuildingFilter = {
  projectId?: number;
  code?: string;
  name?: string;
  addressLine1?: string;
  status?: BuildingStatusDto;
};

export type PrtyBuildingPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: PrtyBuildingFilter;
};

export type PrtyFloorFilter = {
  buildingId?: number;
  floorNumber?: number;
  displayName?: string;
  layout?: string;
  width?: number;
  length?: number;
  status?: FloorStatusDto;
};

export type PrtyFloorPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: PrtyFloorFilter;
};

export type PrtyUnitFilter = {
  /** Free-text search across unit fields (preferred over separate name/code for explore). */
  keyword?: string;
  floorId?: number;
  unitTypeId?: number;
  code?: string;
  name?: string;
  layout?: string;
  status?: UnitStatusDto;
  capacity?: number;
  reservable?: boolean;
  bookable?: boolean;
  /** When supported by the units API, narrows to lease-style spaces (mutually exclusive with bookable in normal use). */
  rentable?: boolean;
  minimumReservationTimeHours?: number;
  availableFromTime?: string;
  availableToTime?: string;
  /** Geographic / hierarchy filters (supported when backend implements them). */
  projectId?: number;
  buildingId?: number;
  cityId?: number;
  countryId?: number;
};

export type PrtyUnitPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: PrtyUnitFilter;
};

export type PrtyUnitImageDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  unitId?: number;
  docuDocumentId?: number;
  filePath?: string;
  sortOrder?: number;
};

export type PrtyUnitImageDocumentRegistration = {
  documentType: "PHOTO" | "OTHER";
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: string;
  expiryDate?: string | null;
};

export type PrtyUnitImageCreateRequest = {
  unitId: number;
  docuDocumentId?: number;
  sortOrder?: number;
  document?: PrtyUnitImageDocumentRegistration;
};

export type PrtyUnitImageUpdateRequest = {
  unitId: number;
  docuDocumentId?: number;
  sortOrder?: number;
};

export type PrtyUnitImageFilter = {
  unitId?: number;
  docuDocumentId?: number;
};

export type PrtyUnitImagePageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: PrtySortOrderDto;
  filter?: PrtyUnitImageFilter;
};

/** Admin AI project-setup chat (`POST /ai/project-setup/chat`). */
export type PrtyProjectSetupAiChatMessage = {
  role: string;
  content: string;
};

export type PrtyProjectSetupAiChatRequest = {
  messages: PrtyProjectSetupAiChatMessage[];
  clientContext?: string | null;
};

export type PrtyProjectSetupSuggestedBasics = {
  name?: string | null;
  cityId?: number | null;
  cityName?: string | null;
  timezone?: string | null;
  /** ACTIVE | MAINTENANCE | CLOSED */
  status?: string | null;
};

export type PrtyProjectSetupUnitDraft = {
  unitType?: string | null;
  code?: string | null;
  name?: string | null;
  capacity?: number | null;
  status?: string | null;
};

export type PrtyProjectSetupFloorDraft = {
  floorNumber?: number | null;
  displayName?: string | null;
  status?: string | null;
  units?: PrtyProjectSetupUnitDraft[];
};

export type PrtyProjectSetupBuildingDraft = {
  code?: string | null;
  name?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  status?: string | null;
  floors?: PrtyProjectSetupFloorDraft[];
};

export type PrtyProjectSetupSuggestedStructure = {
  buildings?: PrtyProjectSetupBuildingDraft[];
};

export type PrtyProjectSetupAiChatResponse = {
  reply: string;
  suggestedBasics?: PrtyProjectSetupSuggestedBasics | null;
  suggestedStructure?: PrtyProjectSetupSuggestedStructure | null;
  quickReplies: string[];
  /** True when this turn is apply-only (no suggestion chips). */
  applyOnly?: boolean;
};

/**
 * Transactional create project + buildings + floors + units (`POST /projects/nested`).
 * Matches lily-backend {@code PrtyProjectNestedCreateRequest}.
 */
export type PrtyNestedUnitPayload = {
  unitTypeId: number;
  code: string;
  name: string;
  layout?: string;
  capacity?: number;
  totalAreaSqm?: number;
  pricePerMinute?: number;
  promoPrice?: number | null;
  pricePerMonth?: number | null;
  pricePerYear?: number | null;
  depositPricePerDay?: number | null;
  minimumReservationTimeHours?: number;
  availableFromTime?: string;
  availableToTime?: string;
  rentable: boolean;
  bookable: boolean;
  needApproval: boolean;
  facility: boolean;
  status: UnitStatusDto;
};

export type PrtyNestedFloorPayload = {
  floorNumber: number;
  displayName: string;
  layout?: string;
  totalAreaSqm?: number;
  width?: number;
  length?: number;
  status: FloorStatusDto;
  units: PrtyNestedUnitPayload[];
};

export type PrtyNestedBuildingPayload = {
  code: string;
  name: string;
  addressLine1?: string;
  addressLine2?: string;
  totalAreaSqm?: number;
  status: BuildingStatusDto;
  floors: PrtyNestedFloorPayload[];
};

export type PrtyProjectNestedCreateRequest = {
  project: PrtyProjectCreateRequest;
  buildings: PrtyNestedBuildingPayload[];
};

export type DayPassPackageDto = {
  id?: number;
  unitId?: number;
  unitCode?: string;
  unitName?: string;
  packageName: string;
  startTime: string;
  endTime: string;
  price: number;
  isActive?: boolean;
  sortOrder?: number;
};

export type DayPassPackageUpsertItem = {
  id?: number | null;
  packageName: string;
  startTime: string;
  endTime: string;
  price: number;
  isActive?: boolean;
  sortOrder?: number;
};

export type DayPassPackageReplaceRequest = {
  packages: DayPassPackageUpsertItem[];
};


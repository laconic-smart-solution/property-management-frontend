/** Mirrors backend `/api/tnnt/v1` schemas (tnnt-* prefix). */

export type TnntApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

export type CustomerTypeDto = "INDIVIDUAL" | "CORPORATE";
export type CustomerStatusDto = "ACTIVE" | "INACTIVE" | "BLACKLISTED";
export type PreferredLanguageDto = "EN" | "TH";
export type OccupancyTypeDto = "LEASE" | "RESERVATION";
export type OccupancyStatusDto = "ACTIVE" | "ENDED" | "CANCELLED";
export type TnntSortOrderDto = "ASC" | "DESC";

/** Combines TNNT_CUSTOMER + TNNT_CUSTOMER_DETAILS (backend returns joined). */
export type TnntCustomerDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  userId?: number;
  userAccountId?: number;
  userEmail?: string;
  userFirstName?: string;
  userLastName?: string;
  isEnable?: number;
  companyName?: string;
  customerType?: CustomerTypeDto;
  nationality?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  status?: CustomerStatusDto;
  preferredLanguage?: PreferredLanguageDto;
};

export type TnntOccupancyDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  customerId?: number;
  contractId?: number;
  unitId?: number;
  moveInDate?: string;
  moveOutDate?: string;
  occupancyType?: OccupancyTypeDto;
  status?: OccupancyStatusDto;
  isEnable?: number;
};

// ---- Page / filter types ----

export type TnntPageMeta = {
  totalElements?: number;
  totalPages?: number;
  pageNumber?: number;
  pageSize?: number;
  /** Spring-style aliases */
  number?: number;
  size?: number;
  [key: string]: unknown;
};

export type TnntPageResult<T> = {
  data: T[];
  meta: TnntPageMeta;
  totalCount: number;
  totalPages: number;
};

export type TnntCustomerFilter = {
  companyName?: string;
  phone?: string;
  customerType?: CustomerTypeDto;
  status?: CustomerStatusDto;
};

export type TnntCustomerPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: TnntSortOrderDto;
  filter?: TnntCustomerFilter;
};

// ---- Request types ----

export type TnntCustomerCreateRequest = {
  companyName: string;
  customerType: CustomerTypeDto;
  nationality?: string;
  phone: string;
  address?: string;
  taxId?: string;
  preferredLanguage: PreferredLanguageDto;
  status: CustomerStatusDto;
};

export type TnntCustomerUpdateRequest = TnntCustomerCreateRequest;

export type TnntOccupancyCreateRequest = {
  customerId: number;
  unitId: number;
  contractId?: number;
  occupancyType: OccupancyTypeDto;
  moveInDate: string;
  moveOutDate?: string;
  status: OccupancyStatusDto;
};

export type TnntOccupancyUpdateRequest = Omit<TnntOccupancyCreateRequest, "customerId">;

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
export type LeaseAgreementTypeDto = "RESIDENTIAL" | "COMMERCIAL";
export type LeaseContractStatusDto =
  | "DRAFT"
  | "PENDING_SIGNATURE"
  | "ACTIVE"
  | "EXPIRED"
  | "TERMINATED";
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
  /** Lily `user.username` when the row is backed by `/users/pageable`. */
  username?: string;
  /** Organization role from Lily user (`roleName`). */
  roleId?: number;
  roleName?: string;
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

export type TnntLeaseContractDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  customerId?: number;
  unitId?: number;
  contractNumber?: string;
  agreementType?: LeaseAgreementTypeDto;
  agreementDate?: string;
  leaseStartDate?: string;
  leaseEndDate?: string;
  monthlyRent?: number;
  securityDeposit?: number;
  currencyCode?: string;
  status?: LeaseContractStatusDto;
  formDataJson?: string;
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
  userId?: number;
  companyName: string;
  customerType: CustomerTypeDto;
  nationality?: string;
  phone?: string;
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

export type LeaseFormDataPayload = {
  agreementDate: string;
  landlord: {
    type: "INDIVIDUAL" | "COMPANY";
    name: string;
    idNumber: string;
    address: string;
    phone: string;
    email: string;
  };
  tenant: {
    type: "INDIVIDUAL" | "COMPANY";
    name: string;
    idNumber: string;
    address: string;
    phone: string;
    email: string;
  };
  premises: {
    projectId?: number;
    buildingId?: number;
    floorId?: number;
    unitId?: number;
    furnishingStatus: "FULL" | "PARTIAL" | "NONE";
    includedItems: string;
    usePurpose: "RESIDENTIAL" | "COMMERCIAL";
    commercialUseDetails?: string;
    possessionDate?: string;
  };
  leaseStart: string;
  leaseEnd: string;
  minimumPeriod: string;
  rent: {
    amount: number;
    currency: "THB" | "USD";
    paymentDueDay: number;
    paymentMethods: string[];
    bankDetails?: string;
  };
  deposit: {
    months: number;
    amount: number;
  };
  utilitiesIncluded: string[];
  additionalCharges: { label: string; amount: number }[];
  latePayment: {
    gracePeriodDays: number;
    feeType: "FIXED" | "PERCENTAGE";
    feeValue: number;
  };
  additionalRestrictions: string;
  facilitiesIncluded: string[];
  facilityNotes: string;
  maxOccupants: number;
  occupantNames: { name: string; relationship: string }[];
  tenantResponsibilities: string;
  landlordResponsibilities: string;
  approvedAlterations: string;
  noticePeriod: { value: number; unit: "DAYS" | "WEEKS" | "MONTHS" };
  earlyTerminationConditions: string;
  additionalMoveOutConditions: string;
  depositUsableFor: string[];
  depositReturnDays: number;
  settlementDeadline: { value: number; unit: "DAYS" | "WEEKS" | "MONTHS" };
  renewal: {
    type: "AUTOMATIC" | "MANUAL" | "NONE";
    noticeMonths?: number;
    terms?: string;
  };
  liabilityClauses: string;
  generalProvisions: string;
  signatureMethod: "IN_PERSON" | "DIGITAL" | "LATER";
  landlordSignatureDate?: string;
  tenantSignatureDate?: string;
  status: "DRAFT" | "PENDING_SIGNATURE" | "ACTIVE";
};

export type TnntLeaseContractCreateRequest = {
  customerId: number;
  unitId?: number;
  agreementType: LeaseAgreementTypeDto;
  agreementDate?: string;
  leaseStartDate?: string;
  leaseEndDate?: string;
  monthlyRent?: number;
  securityDeposit?: number;
  currencyCode?: string;
  status: LeaseContractStatusDto;
  formData: LeaseFormDataPayload;
};

export type TnntLeaseContractUpdateRequest = TnntLeaseContractCreateRequest;

/** `PATCH /api/tnnt/v1/contracts/{id}/status` */
export type TnntLeaseContractStatusUpdateRequest = {
  status: LeaseContractStatusDto;
};

export const TNNT_LEASE_CONTRACT_STATUSES: LeaseContractStatusDto[] = [
  "DRAFT",
  "PENDING_SIGNATURE",
  "ACTIVE",
  "EXPIRED",
  "TERMINATED",
];

export type TnntLeaseContractFilter = {
  customerId?: number;
  unitId?: number;
  contractNumber?: string;
  agreementType?: LeaseAgreementTypeDto;
  status?: LeaseContractStatusDto;
  agreementDate?: string;
  leaseStartDate?: string;
  leaseEndDate?: string;
};

export type TnntLeaseContractPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: TnntSortOrderDto;
  filter?: TnntLeaseContractFilter;
};

export type TnntPrtyUnitDto = {
  id?: number;
  code?: string;
  name?: string;
  floorDisplayName?: string;
  capacity?: number;
  status?: string;
};

export type TnntPrtyUnitFilter = {
  code?: string;
  name?: string;
};

export type TnntPrtyUnitPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: TnntSortOrderDto;
  filter?: TnntPrtyUnitFilter;
};

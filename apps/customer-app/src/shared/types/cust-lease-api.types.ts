/**
 * Subset of tenant-management `tnnt-api.types` for `/api/tnnt/v1/contracts/*`.
 * Kept in customer-app so this app does not import the tenant module.
 */

export type TnntApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: unknown;
};

export type LeaseAgreementTypeDto = "RESIDENTIAL" | "COMMERCIAL";
export type LeaseContractStatusDto =
  | "DRAFT"
  | "PENDING_SIGNATURE"
  | "ACTIVE"
  | "EXPIRED"
  | "TERMINATED";

export type TnntSortOrderDto = "ASC" | "DESC";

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

/** Parsed from {@link TnntLeaseContractDto.formDataJson} — same shape as tenant `LeaseFormDataPayload`. */
export type CustLeaseFormDataPayload = {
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

export type TnntPageMeta = {
  totalElements?: number;
  totalPages?: number;
  pageNumber?: number;
  pageSize?: number;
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

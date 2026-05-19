/**
 * Contract DTOs for customer app screens.
 * Primary shape matches OpenAPI {@link ServiceContractDto} (`/api/v1/service-contracts/*`).
 * Optional fields may appear from older payloads or server extensions.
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

/** OpenAPI `ServiceContractDto.MaintenanceRequestFeeDto` */
export type ServiceContractMaintenanceRequestFeeDto = {
  id?: number;
  feeTypeId?: number;
  feeTypeName?: string;
  customerFeePercentage?: number;
  ownerFeePercentage?: number;
};

/** OpenAPI `AdditionalFormValueDto` on service contracts. */
export type ServiceContractAdditionalFormValueDto = {
  id?: number;
  inputId?: number;
  fieldName?: string;
  valueText?: string;
};

/** OpenAPI `ServiceContractPaymentTerm` — used when {@link TnntLeaseContractDto.billingCycle} is `CUSTOM`. */
export type ServiceContractPaymentTermDto = {
  id?: number;
  serviceOfferId?: number;
  deliverables?: string;
  /** Percent of total (0–100) for this milestone. */
  paymentPercent?: number;
};

/** OpenAPI `ServiceContractDto` plus optional legacy / extended fields. */
export type TnntLeaseContractDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number;
  customerUserId?: number;
  /** Legacy primary offer id; mirrors first {@link serviceIds} when links exist. */
  serviceId?: number;
  /** Bundled catalog offers in display order (when returned by API). */
  serviceIds?: number[];
  entityType?: string;
  entityId?: number;
  contractStartDate?: string;
  contractEndDate?: string;
  renew?: boolean;
  billingCycle?: string;
  /** Negotiated recurring amount (THB) when catalog prices are zero or overridden. */
  agreedPaymentAmountThb?: number | null;
  /** Milestone rows when billing is custom (deliverables + percent). */
  paymentTerms?: ServiceContractPaymentTermDto[];
  cancellationNoticePeriod?: number;
  additionalFormId?: number;
  additionalFormValues?: ServiceContractAdditionalFormValueDto[];
  /** OpenAPI `MaintenanceRequestFeeDto[]` on service contracts (when returned by API). */
  maintenanceRequestFees?: ServiceContractMaintenanceRequestFeeDto[];
  /** Legacy or extended (not in base OpenAPI schema). */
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
  /** When returned by the API (invoicing). ISO date string. */
  invoiceDueDate?: string;
  /** Day of month (1-31) for recurring billing when returned by API. */
  invoiceDueDayOfMonth?: number;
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

/** OpenAPI `ServiceContractFilter` for `POST /api/v1/service-contracts/pageable`. */
export type TnntLeaseContractFilter = {
  organizationId?: number;
  serviceId?: number;
  /** Case-insensitive partial match on entity_type. */
  entityType?: string;
  entityId?: number;
  customerUserId?: number;
};

/** OpenAPI `ServiceContractPageRequest`. */
export type TnntLeaseContractPageRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: TnntSortOrderDto;
  filter?: TnntLeaseContractFilter;
};

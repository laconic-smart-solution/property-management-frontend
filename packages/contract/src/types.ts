/** Matches `frm_option` / API option row. */
export type FrmOptionDto = {
  id?: number;
  inputId?: number;
  label: string;
  value: string;
  displayOrder: number;
};

/** Matches `frm_input` / API input row. */
export type FrmInputDto = {
  id?: number;
  formId?: number;
  inputType: string;
  fieldName: string;
  label: string;
  displayOrder: number;
  required: boolean;
  placeholder: string | null;
  /** Template prefill shown when the form is opened (e.g. rich HTML). */
  defaultValue?: string | null;
  options: FrmOptionDto[];
};

/** Matches `frm_form` with nested inputs (GET response). */
export type FrmFormDto = {
  id: number;
  name: string;
  organizationId?: number | null;
  createdAt?: string;
  updatedAt?: string;
  inputs: FrmInputDto[];
};

/** Create/update body: nested inputs; include server ids on update to preserve rows linked to submissions. */
export type FrmFormInputUpsert = {
  id?: number;
  inputType: string;
  fieldName: string;
  label: string;
  displayOrder: number;
  required: boolean;
  placeholder: string | null;
  /** Optional prefill stored on the template. */
  defaultValue?: string | null;
  options: Array<{
    id?: number;
    label: string;
    value: string;
    displayOrder: number;
  }>;
};

export type FrmFormUpsertBody = {
  name: string;
  inputs: FrmFormInputUpsert[];
};

/** Filter for `POST /frm/forms/pageable` (case-insensitive partial match on `name`). */
export type FrmFormFilter = {
  organizationId?: number;
  name?: string;
};

/** Body for `POST /frm/forms/pageable`. */
export type FrmFormPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: FrmFormFilter;
};

/** Pagination meta returned on Lily pageable responses (`meta` on envelope). */
export type LilyFrmPageMeta = {
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
};

export type ServiceContractEntityType =
  | "PROJECT"
  | "BUILDING"
  | "FLOOR"
  | "UNIT"
  | "CUSTOMER_BOOKING"
  | "SERVICE_OFFER"
  | string;

export type ServiceContractBillingCycle =
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMI_ANNUALLY"
  | "ANNUALLY"
  | "CUSTOM";

export type ServiceContractPaymentTerm = {
  id?: number;
  serviceOfferId?: number | null;
  deliverables: string;
  paymentPercent: number;
};

export type MaintenanceRequestFeeTypeDto = {
  id: number;
  organizationId?: number | null;
  name: string;
  createdAt?: string;
  updatedAt?: string;
};

export type MaintenanceRequestFeeRow = {
  feeTypeId: number;
  customerFeePercentage: number;
  ownerFeePercentage: number;
};

/** `GET /service-contracts/{id}` row. */
export type ServiceContractDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  customerUserId: number;
  serviceId?: number | null;
  /** Ordered bundled offers (`service_contract_service`); empty/absent ⇒ fall back to {@link serviceId}. */
  serviceIds?: number[];
  /** When set with {@link entityId}, ties the contract to a property entity (e.g. unit). */
  entityType?: ServiceContractEntityType | string | null;
  entityId?: number | null;
  contractStartDate: string;
  contractEndDate: string;
  /** Preset term in months: 1, 3, 6, or 12. */
  contractTermMonths?: number | null;
  /** Day of month (1-31) for recurring billing; primary field when set. */
  invoiceDueDayOfMonth?: number | null;
  /** Day of month (1-31) on which the recurring invoice is billed. */
  billingDayOfMonth?: number | null;
  /** True after customer sign-off; this activates repayment-schedule invoice automation. */
  customerSigned: boolean;
  /** Legacy absolute due date; server may return null after migrate. */
  invoiceDueDate?: string | null;
  renew: boolean;
  billingCycle: ServiceContractBillingCycle | string;
  cancellationNoticePeriod: number;
  additionalFormId: number | null;
  additionalFormValues?: ServiceContractAdditionalFormValueDto[];
  maintenanceRequestFees?: Array<{
    id?: number;
    feeTypeId?: number;
    feeTypeName?: string;
    customerFeePercentage?: number;
    ownerFeePercentage?: number;
  }>;
  paymentTerms?: ServiceContractPaymentTerm[];
  repaymentSchedule?: ServiceContractRepaymentScheduleDto[];
  /** When set, recurring billing uses this amount instead of summing catalog standard prices. */
  agreedPaymentAmountThb?: number | null;
  securityDepositThb?: number | null;
  organizationId?: number | null;
};

export type ServiceContractRepaymentScheduleStatus =
  | "SCHEDULED"
  | "INVOICED"
  | "PAID"
  | "CANCELLED";

export type ServiceContractRepaymentScheduleDto = {
  id: number;
  installmentNumber: number;
  periodStartDate?: string | null;
  periodEndDate?: string | null;
  billingDate: string;
  dueDate: string;
  amountThb: number;
  status: ServiceContractRepaymentScheduleStatus;
  notes?: string | null;
  taxInvoiceId?: number | null;
  taxInvoiceNumber?: string | null;
};

export type ServiceContractAdditionalFormValueDto = {
  id?: number;
  inputId?: number;
  fieldName?: string;
  valueText?: string | null;
};

/** Filter for `POST /service-contracts/pageable`. */
export type ServiceContractFilter = {
  organizationId?: number;
  serviceId?: number;
  /** Case-insensitive partial match on entity_type (OpenAPI). */
  entityType?: string;
  entityId?: number;
  customerUserId?: number;
  customerName?: string;
  startDateFrom?: string;
  startDateTo?: string;
  endDateFrom?: string;
  endDateTo?: string;
  dateFrom?: string;
  dateTo?: string;
};

/** Body for `POST /service-contracts/pageable`. */
export type ServiceContractPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: ServiceContractFilter;
};

/** Matches OpenAPI `ServiceContractCreateRequest` (`POST /service-contracts`). */
export type ServiceContractCreateBody = {
  organizationId?: number;
  customerUserId: number;
  /** Preferred: bundle one or more offers in UI order; legacy clients may send only {@link serviceId}. */
  serviceIds?: number[];
  serviceId?: number | null;
  entityType?: ServiceContractEntityType | string | null;
  entityId?: number | null;
  contractStartDate: string;
  contractEndDate: string;
  /** Preset term in months: 1, 3, 6, or 12. */
  contractTermMonths?: number | null;
  /** Day of month (1-31) for recurring billing; primary field when set. */
  invoiceDueDayOfMonth?: number | null;
  /** Day of month (1-31) on which the recurring invoice is billed. */
  billingDayOfMonth?: number | null;
  /** Legacy absolute due date; server may return null after migrate. */
  invoiceDueDate?: string | null;
  renew: boolean;
  billingCycle: ServiceContractBillingCycle | string;
  cancellationNoticePeriod: number;
  additionalFormId?: number | null;
  submittedByUserId?: number;
  additionalFormValues?: Array<{
    inputId: number;
    value?: string | null;
  }>;
  maintenanceRequestFees?: MaintenanceRequestFeeRow[];
  paymentTerms?: ServiceContractPaymentTerm[];
  /** Negotiated recurring amount (THB) when catalog prices are zero or overridden. */
  agreedPaymentAmountThb?: number | null;
  securityDepositThb?: number | null;
};

export type ServiceContractUpdateBody = Partial<ServiceContractCreateBody>;

/** `PUT /service-contracts/{id}/additional-form` — update template link and submission answers only. */
export type ServiceContractUpdateAdditionalFormBody = {
  additionalFormId: number;
  submittedByUserId?: number;
  additionalFormValues: Array<{
    inputId: number;
    value?: string | null;
  }>;
};

/** Paper size for additional-form PDF export; matches backend `AdditionalFormPdfPageSize`. */
export type ServiceContractAdditionalFormPdfPageSize = "A4" | "A5" | "LETTER";

/** `POST /service-contracts/{id}/additional-form-pdf/preview` — same as export PDF but merges unsaved values. */
export type ServiceContractAdditionalFormPdfPreviewBody = {
  overrides: Array<{
    inputId: number;
    value?: string | null;
  }>;
  /** Optional; default A4 on server. */
  pageSize?: ServiceContractAdditionalFormPdfPageSize;
};

/** `POST /service-contracts/{id}/duplicate` — optional overrides; omitted fields copy from source. */
export type ServiceContractDuplicateBody = Partial<ServiceContractCreateBody>;

export type LilyFrmEnvelope<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: unknown;
};

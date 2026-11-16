import type { MaintenanceRequestFeeRow } from "@repo/contract";

export type {
  FrmFormDto,
  FrmFormFilter,
  FrmFormInputUpsert,
  FrmFormPageRequest,
  FrmFormUpsertBody,
  FrmInputDto,
  FrmOptionDto,
  LilyFrmEnvelope,
  LilyFrmPageMeta,
  MaintenanceRequestFeeTypeDto,
} from "@repo/contract";

export type { MaintenanceRequestFeeRow };

export type RentalContractEntityType =
  | "PROJECT"
  | "BUILDING"
  | "FLOOR"
  | "UNIT"
  | "CUSTOMER_BOOKING"
  | string;

export type RentalContractBillingCycle =
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMI_ANNUALLY"
  | "ANNUALLY";

export type RentalContractAdditionalFormValueDto = {
  id?: number;
  inputId?: number;
  fieldName?: string;
  valueText?: string | null;
};

export type RentalContractMaintenanceRequestFeeDto = {
  id?: number;
  feeTypeId?: number;
  feeTypeName?: string;
  customerFeePercentage?: number;
  ownerFeePercentage?: number;
};

export type RentalContractRepaymentScheduleStatus =
  | "SCHEDULED"
  | "INVOICED"
  | "PAID"
  | "OVERDUE"
  | "SKIPPED"
  | "CANCELLED";

export type RentalContractRepaymentScheduleDto = {
  id: number;
  installmentNumber: number;
  periodStartDate?: string | null;
  periodEndDate?: string | null;
  billingDate: string;
  dueDate: string;
  amountThb: number;
  status: RentalContractRepaymentScheduleStatus;
  notes?: string | null;
  taxInvoiceId?: number | null;
  taxInvoiceNumber?: string | null;
};

/** `GET /rental-contracts/{id}` row. */
export type RentalContractDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number | null;
  customerUserId: number;
  holdingDepositAgreementId?: number | null;
  entityType?: RentalContractEntityType | string | null;
  entityId?: number | null;
  contractStartDate: string;
  contractEndDate: string;
  contractTermMonths?: number | null;
  invoiceDueDayOfMonth?: number | null;
  invoiceDueDate?: string | null;
  renew: boolean;
  billingCycle: RentalContractBillingCycle | string;
  cancellationNoticePeriod: number;
  agreedPaymentAmountThb?: number | null;
  securityDepositThb?: number | null;
  customerSigned?: boolean;
  repaymentSchedule?: RentalContractRepaymentScheduleDto[];
  additionalFormId: number | null;
  additionalFormValues?: RentalContractAdditionalFormValueDto[];
  maintenanceRequestFees?: RentalContractMaintenanceRequestFeeDto[];
};

/** Filter for `POST /rental-contracts/pageable`. */
export type RentalContractFilter = {
  organizationId?: number;
  entityType?: string;
  entityId?: number;
  customerUserId?: number;
  customerName?: string;
  holdingDepositAgreementId?: number;
  startDateFrom?: string;
  startDateTo?: string;
  endDateFrom?: string;
  endDateTo?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
};

/** Body for `POST /rental-contracts/pageable`. */
export type RentalContractPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: RentalContractFilter;
};

/** Matches OpenAPI `RentalContractCreateRequest`. */
export type RentalContractCreateBody = {
  organizationId?: number;
  customerUserId: number;
  holdingDepositAgreementId?: number | null;
  entityType?: RentalContractEntityType | string | null;
  entityId?: number | null;
  contractStartDate: string;
  contractEndDate: string;
  contractTermMonths?: number | null;
  invoiceDueDayOfMonth?: number | null;
  invoiceDueDate?: string | null;
  renew: boolean;
  billingCycle: RentalContractBillingCycle | string;
  cancellationNoticePeriod: number;
  agreedPaymentAmountThb: number;
  securityDepositThb?: number | null;
  additionalFormId?: number | null;
  submittedByUserId?: number;
  additionalFormValues?: Array<{
    inputId: number;
    value?: string | null;
  }>;
  maintenanceRequestFees?: MaintenanceRequestFeeRow[];
};

export type RentalContractUpdateBody = Partial<RentalContractCreateBody>;

/** `PUT /rental-contracts/{id}/additional-form`. */
export type RentalContractUpdateAdditionalFormBody = {
  additionalFormId: number;
  submittedByUserId?: number;
  additionalFormValues: Array<{
    inputId: number;
    value?: string | null;
  }>;
};

export type RentalContractAdditionalFormPdfPageSize = "A4" | "A5" | "LETTER";

export type RentalContractAdditionalFormPdfPreviewBody = {
  overrides: Array<{
    inputId: number;
    value?: string | null;
  }>;
  pageSize?: RentalContractAdditionalFormPdfPageSize;
};

/** `POST /rental-contracts/{id}/duplicate`. */
export type RentalContractDuplicateBody = Partial<RentalContractCreateBody>;

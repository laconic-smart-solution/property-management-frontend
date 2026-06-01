import type { TnntApiEnvelope, TnntPageResult } from "./cust-lease-api.types";

export type { TnntApiEnvelope, TnntPageResult };

/** OpenAPI `RentalContractDto` (`/api/v1/rental-contracts/*`). */
export type CustRentalContractDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number | null;
  customerUserId: number;
  holdingDepositAgreementId?: number | null;
  entityType?: string | null;
  entityId?: number | null;
  contractStartDate: string;
  contractEndDate: string;
  invoiceDueDayOfMonth?: number | null;
  invoiceDueDate?: string | null;
  renew: boolean;
  billingCycle?: string | null;
  cancellationNoticePeriod?: number | null;
  agreedPaymentAmountThb?: number | null;
  additionalFormId?: number | null;
  additionalFormValues?: Array<{
    id?: number;
    inputId?: number;
    fieldName?: string;
    valueText?: string | null;
  }>;
  maintenanceRequestFees?: Array<{
    id?: number;
    feeTypeId?: number;
    feeTypeName?: string;
    customerFeePercentage?: number;
    ownerFeePercentage?: number;
  }>;
};

export type CustRentalContractFilter = {
  organizationId?: number;
  entityType?: string;
  entityId?: number;
  customerUserId?: number;
  holdingDepositAgreementId?: number;
};

export type CustRentalContractPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: CustRentalContractFilter;
};

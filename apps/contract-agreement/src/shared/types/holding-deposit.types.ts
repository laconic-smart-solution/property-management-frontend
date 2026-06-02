export type LilyEnvelope<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: LilyPageMeta | null;
};

export type LilyPageMeta = {
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
};

export type HoldingDepositAgreementStatus =
  | "DRAFT"
  | "ACTIVE"
  | "SIGNED"
  | "FORFEITED"
  | "CANCELLED";

export type HoldingDepositCalculationBasis = "DAILY_RATE" | "PERCENTAGE" | "FIXED";
export type HoldingDepositPaymentMethod = "CASH" | "BANK_TRANSFER" | "OTHER";
export type HoldingDepositApplyOnSign =
  | "FIRST_MONTH_RENT"
  | "SECURITY_DEPOSIT"
  | "FULL_REFUND"
  | "OTHER";

export type HoldingDepositLedgerEntryType =
  | "RECEIPT"
  | "CONVERT_TO_REVENUE"
  | "CONVERT_TO_SECURITY_DEPOSIT"
  | "FORFEIT";

export type HoldingDepositLedgerAccount =
  | "CASH"
  | "UNEARNED_REVENUE"
  | "REVENUE"
  | "SECURITY_DEPOSIT_LIABILITY";

export type HoldingDepositExtensionDto = {
  id: number;
  extensionNumber?: number | null;
  addendumRef?: string | null;
  addendumDate?: string | null;
  originalHoldStartDate?: string | null;
  originalHoldEndDate?: string | null;
  newHoldEndDate?: string | null;
  additionalDays?: number | null;
  extensionFeeAmount?: number | null;
  extensionFeeWaived?: boolean | null;
  extensionFeeBasis?: HoldingDepositCalculationBasis | null;
  extensionFeePaymentMethod?: HoldingDepositPaymentMethod | null;
  extensionFeeBankName?: string | null;
  extensionFeeBankAccountName?: string | null;
  extensionFeeBankAccountNo?: string | null;
  extensionFeePaymentDate?: string | null;
  extensionFeeTransferReference?: string | null;
  notes?: string | null;
};

export type HoldingDepositLinkedContractSummaryDto = {
  id: number;
  contractStartDate?: string | null;
  contractEndDate?: string | null;
  billingCycle?: string | null;
  agreedPaymentAmountThb?: number | null;
  securityDepositThb?: number | null;
};

export type HoldingDepositAgreementDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number | null;
  documentRef?: string | null;
  agreementDate?: string | null;
  customerUserId?: number | null;
  landlordCompanyName?: string | null;
  landlordRegistrationNo?: string | null;
  landlordAddress?: string | null;
  landlordRepresentativeName?: string | null;
  landlordRepresentativePosition?: string | null;
  customerType?: string | null;
  customerFullName?: string | null;
  customerNationalId?: string | null;
  customerCompanyRegistrationNo?: string | null;
  customerAddress?: string | null;
  customerPhone?: string | null;
  customerEmail?: string | null;
  entityType?: string | null;
  entityId?: number | null;
  projectName?: string | null;
  buildingName?: string | null;
  floorName?: string | null;
  unitName?: string | null;
  unitType?: string | null;
  unitSizeSqm?: number | null;
  monthlyRentAmount?: number | null;
  monthlyRentAmountWords?: string | null;
  depositAmount?: number | null;
  depositAmountWords?: string | null;
  depositCalculationBasis?: HoldingDepositCalculationBasis | null;
  depositDailyRateDays?: number | null;
  depositPercentageRate?: number | null;
  depositCalculatedAmount?: number | null;
  paymentMethod?: HoldingDepositPaymentMethod | null;
  paymentMethodOther?: string | null;
  paymentDate?: string | null;
  bankName?: string | null;
  bankAccountName?: string | null;
  bankAccountNo?: string | null;
  bankTransferDate?: string | null;
  bankTransferReference?: string | null;
  holdStartDate?: string | null;
  holdEndDate?: string | null;
  holdDays?: number | null;
  applyOnSign?: HoldingDepositApplyOnSign | null;
  applyOnSignOther?: string | null;
  noRefundUnusedDays?: boolean | null;
  reminderDays?: number | null;
  refundBusinessDays?: number | null;
  disputeResolutionDays?: number | null;
  maxExtensions?: number | null;
  maxTotalHoldDays?: number | null;
  status?: HoldingDepositAgreementStatus | null;
  submittedAt?: string | null;
  extensions?: HoldingDepositExtensionDto[] | null;
  ledgerEntries?: HoldingDepositLedgerEntryDto[] | null;
  linkedServiceContracts?: HoldingDepositLinkedContractSummaryDto[] | null;
  linkedRentalContracts?: HoldingDepositLinkedContractSummaryDto[] | null;
};

export type HoldingDepositLedgerEntryDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  entryType?: HoldingDepositLedgerEntryType | null;
  account?: HoldingDepositLedgerAccount | null;
  debitAmount?: number | null;
  creditAmount?: number | null;
  currencyCode?: string | null;
  occurredAt?: string | null;
  notes?: string | null;
};

export type HoldingDepositConvertBody = {
  applyOnSign: HoldingDepositApplyOnSign;
  applyOnSignOther?: string | null;
};

export type HoldingDepositForfeitBody = {
  reason?: string | null;
};

export type HoldingDepositPageFilter = {
  organizationId?: number;
  customerUserId?: number;
  entityType?: string;
  entityId?: number;
  documentRef?: string;
  status?: HoldingDepositAgreementStatus;
};

export type HoldingDepositPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: HoldingDepositPageFilter;
};

export type HoldingDepositUpsertBody = Partial<HoldingDepositAgreementDto> & {
  organizationId?: number;
  customerUserId?: number | null;
};

export type HoldingDepositExtensionCreateBody = {
  addendumRef?: string;
  addendumDate?: string;
  newHoldEndDate: string;
  extensionFeeAmount?: number | null;
  extensionFeeWaived?: boolean | null;
  extensionFeeBasis?: HoldingDepositCalculationBasis | null;
  extensionFeePaymentMethod?: HoldingDepositPaymentMethod | null;
  extensionFeeBankName?: string | null;
  extensionFeeBankAccountName?: string | null;
  extensionFeeBankAccountNo?: string | null;
  extensionFeePaymentDate?: string | null;
  extensionFeeTransferReference?: string | null;
  notes?: string | null;
};

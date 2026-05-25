export type CustomerHoldingDepositStatus =
  | "ACTIVE"
  | "SIGNED"
  | "FORFEITED"
  | "CANCELLED";

export type CustomerHoldingDepositPaymentMethod =
  | "CASH"
  | "BANK_TRANSFER"
  | "OTHER";

export type CustomerHoldingDepositExtension = {
  id: number;
  extensionNumber?: number | null;
  addendumDate?: string | null;
  originalHoldEndDate?: string | null;
  newHoldEndDate?: string | null;
  additionalDays?: number | null;
  extensionFeeAmount?: number | null;
  extensionFeeWaived?: boolean | null;
  extensionFeePaymentMethod?: CustomerHoldingDepositPaymentMethod | null;
  extensionFeeTransferReference?: string | null;
  notes?: string | null;
};

export type CustomerHoldingDepositAgreement = {
  id: number;
  documentRef?: string | null;
  agreementDate?: string | null;
  projectName?: string | null;
  buildingName?: string | null;
  floorName?: string | null;
  unitName?: string | null;
  depositAmount?: number | null;
  holdStartDate?: string | null;
  holdEndDate?: string | null;
  holdDays?: number | null;
  maxExtensions?: number | null;
  maxTotalHoldDays?: number | null;
  status?: CustomerHoldingDepositStatus | null;
  paymentMethod?: CustomerHoldingDepositPaymentMethod | null;
  bankTransferReference?: string | null;
  extensions?: CustomerHoldingDepositExtension[] | null;
};

export type CustomerHoldingDepositExtensionBody = {
  newHoldEndDate: string;
  extensionFeeAmount?: number | null;
  extensionFeeWaived?: boolean | null;
  extensionFeePaymentMethod?: CustomerHoldingDepositPaymentMethod | null;
  extensionFeeBankName?: string | null;
  extensionFeeBankAccountName?: string | null;
  extensionFeeBankAccountNo?: string | null;
  extensionFeePaymentDate?: string | null;
  extensionFeeTransferReference?: string | null;
  notes?: string | null;
};

export type CustomerHoldingDepositPageFilter = {
  status?: CustomerHoldingDepositStatus;
  entityType?: string;
  entityId?: number;
};

export type CustomerHoldingDepositApplyOnSign =
  | "FIRST_MONTH_RENT"
  | "SECURITY_DEPOSIT"
  | "FULL_REFUND"
  | "OTHER";

export type CustomerHoldingDepositCreateBody = {
  unitId: number;
  holdStartDate: string;
  holdEndDate: string;
  depositAmount: number;
  paymentMethod: CustomerHoldingDepositPaymentMethod;
  paymentDate?: string | null;
  bankTransferReference?: string | null;
  customerFullName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  applyOnSign?: CustomerHoldingDepositApplyOnSign | null;
};

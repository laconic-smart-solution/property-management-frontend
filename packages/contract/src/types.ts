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
  options: FrmOptionDto[];
};

/** Matches `frm_form` with nested inputs (GET response). */
export type FrmFormDto = {
  id: number;
  name: string;
  organizationId?: number | null;
  inputs: FrmInputDto[];
};

/** Create/replace body: nested inputs without server ids. */
export type FrmFormInputUpsert = {
  inputType: string;
  fieldName: string;
  label: string;
  displayOrder: number;
  required: boolean;
  placeholder: string | null;
  options: Array<{
    label: string;
    value: string;
    displayOrder: number;
  }>;
};

export type FrmFormUpsertBody = {
  name: string;
  inputs: FrmFormInputUpsert[];
};

export type ServiceContractEntityType = "CUSTOMER_BOOKING" | "SERVICE_OFFER";

export type ServiceContractBillingCycle =
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMI_ANNUALLY"
  | "ANNUALLY"
  | "CUSTOM";

/** `GET /service-contracts/{id}` row. */
export type ServiceContractDto = {
  id: number;
  customerUserId: number;
  entityType: ServiceContractEntityType | string;
  entityId: number;
  contractStartDate: string;
  contractEndDate: string;
  renew: boolean;
  billingCycle: ServiceContractBillingCycle | string;
  cancellationNoticePeriod: number;
  additionalFormId: number | null;
  organizationId?: number | null;
};

export type ServiceContractCreateBody = {
  customerUserId: number;
  entityType: ServiceContractEntityType | string;
  entityId: number;
  contractStartDate: string;
  contractEndDate: string;
  renew: boolean;
  billingCycle: ServiceContractBillingCycle | string;
  cancellationNoticePeriod: number;
  additionalFormId?: number | null;
};

export type ServiceContractUpdateBody = Partial<ServiceContractCreateBody>;

export type LilyFrmEnvelope<T> = {
  success: boolean;
  code?: number;
  message?: string;
  data: T | null;
  meta?: unknown;
};

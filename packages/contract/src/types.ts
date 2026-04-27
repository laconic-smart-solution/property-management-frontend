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

/** `GET /service-contracts/{id}` row. */
export type ServiceContractDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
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

/** Filter for `POST /service-contracts/pageable`. */
export type ServiceContractFilter = {
  organizationId?: number;
  /** Case-insensitive partial match on entity_type (OpenAPI). */
  entityType?: string;
  entityId?: number;
  customerUserId?: number;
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

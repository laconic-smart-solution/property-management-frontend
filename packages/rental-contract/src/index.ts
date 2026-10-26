import type { ContractApis } from "@repo/contract";
import type { RentalContractApis } from "./api/create-rental-contract-apis";

/** Rental APIs expose the same FRM endpoints as {@link ContractApis}. */
export function asContractApisForFrm(apis: RentalContractApis): ContractApis {
  return apis as unknown as ContractApis;
}

export {
  RENTAL_CONTRACT_ADDITIONAL_FORM_IMAGE_FOLDER,
  createRentalContractApis,
  type RentalContractApis,
  type CreateRentalContractApisOptions,
} from "./api/create-rental-contract-apis";
export {
  ContractTermDateFields,
  type ContractTermDateFieldsProps,
} from "@repo/contract";
export {
  DynamicAdditionalFormSection,
  type DynamicAdditionalFormSectionProps,
} from "@repo/contract";
export { MaintenanceRequestFeeTypeCombobox } from "@repo/contract";
export { MaintenanceRequestFeeTypesManageDialog } from "@repo/contract";
export {
  useCreateFrmFormMutation,
  useDeleteFrmFormMutation,
  useFrmFormQuery,
  useFrmFormsPageableQuery,
  useFrmFormsQuery,
  useUpdateFrmFormMutation,
} from "@repo/contract";
export {
  useCreateRentalContractMutation,
  useDeleteRentalContractMutation,
  useDuplicateRentalContractMutation,
  useMaintenanceRequestFeeTypesQuery,
  useRentalContractQuery,
  useRentalContractsPageableQuery,
  useUpdateRentalContractMutation,
  useUpdateRentalContractAdditionalFormMutation,
  useCreateMaintenanceRequestFeeTypeMutation,
  useDeleteMaintenanceRequestFeeTypeMutation,
  useUpdateMaintenanceRequestFeeTypeMutation,
} from "./hooks/use-rental-contract-queries";
export { additionalFormDefaultValues } from "@repo/contract";
export { parseAgreedPaymentAmountThb } from "@repo/contract";
export {
  inferServiceContractTermMonths,
  isServiceContractTermMonths,
  serviceContractTermLabel,
} from "@repo/contract";
export {
  buildContractMentionVariables,
  CONTRACT_MENTION_IDS,
  type ContractMentionContext,
  type ContractMentionId,
} from "@repo/contract";
export { rentalContractQueryKeys } from "./lib/rental-contract-query-keys";
export { frmFormToDynamicFields, frmInputToDynamicField } from "@repo/contract";
export { getFrmFormRevisionKey } from "@repo/contract";
export { normalizeRentalContractDto } from "./lib/normalize-rental-contract-dto";
export {
  RENTAL_CONTRACT_BILLING_CYCLES,
  RENTAL_CONTRACT_PROPERTY_ENTITY_TYPES,
  rentalContractBaseSchema,
  type RentalContractBaseFormValues,
  type RentalContractPropertyEntityType,
} from "./schema/rental-contract-base.schema";
export type {
  FrmInputDto,
  FrmFormDto,
  MaintenanceRequestFeeRow,
} from "@repo/contract";
export type {
  RentalContractAdditionalFormPdfPageSize,
  RentalContractAdditionalFormPdfPreviewBody,
  RentalContractAdditionalFormValueDto,
  RentalContractBillingCycle,
  RentalContractCreateBody,
  RentalContractDuplicateBody,
  RentalContractDto,
  RentalContractEntityType,
  RentalContractFilter,
  RentalContractMaintenanceRequestFeeDto,
  RentalContractPageRequest,
  RentalContractRepaymentScheduleDto,
  RentalContractRepaymentScheduleStatus,
  RentalContractUpdateAdditionalFormBody,
  RentalContractUpdateBody,
} from "./types";

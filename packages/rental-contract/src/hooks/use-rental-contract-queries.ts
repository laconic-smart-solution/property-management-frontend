import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { RentalContractApis } from "../api/create-rental-contract-apis";
import { rentalContractQueryKeys } from "../lib/rental-contract-query-keys";
import type {
  RentalContractCreateBody,
  RentalContractDuplicateBody,
  RentalContractPageRequest,
  RentalContractUpdateAdditionalFormBody,
  RentalContractUpdateBody,
} from "../types";

export function useRentalContractsPageableQuery(
  apis: RentalContractApis,
  body: RentalContractPageRequest,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: rentalContractQueryKeys.rentalContractsPage(body),
    queryFn: () => apis.listRentalContractsPageable(body),
    enabled,
  });
}

export function useMaintenanceRequestFeeTypesQuery(
  apis: RentalContractApis,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: [...rentalContractQueryKeys.root, "maintenance-request-fee-types"],
    queryFn: () =>
      apis.listMaintenanceRequestFeeTypesPageable({
        pageNumber: 1,
        pageSize: 500,
        sortBy: "name",
        sortOrder: "ASC",
      }),
    select: (res) => res.items ?? [],
    enabled,
  });
}

export function useCreateMaintenanceRequestFeeTypeMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { organizationId?: number; name: string }) =>
      apis.createMaintenanceRequestFeeType(body),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: [...rentalContractQueryKeys.root, "maintenance-request-fee-types"],
      });
    },
  });
}

export function useDeleteMaintenanceRequestFeeTypeMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apis.deleteMaintenanceRequestFeeType(id),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: [...rentalContractQueryKeys.root, "maintenance-request-fee-types"],
      });
    },
  });
}

export function useUpdateMaintenanceRequestFeeTypeMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: { organizationId?: number; name: string } }) =>
      apis.updateMaintenanceRequestFeeType(args.id, args.body),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: [...rentalContractQueryKeys.root, "maintenance-request-fee-types"],
      });
    },
  });
}

export function useRentalContractQuery(
  apis: RentalContractApis,
  id: number | null | undefined,
) {
  return useQuery({
    queryKey: rentalContractQueryKeys.rentalContract(id),
    queryFn: () => apis.getRentalContract(id!),
    enabled: id != null && id > 0,
  });
}

function invalidateAllRentalContractLists(qc: QueryClient) {
  void qc.invalidateQueries({
    queryKey: [...rentalContractQueryKeys.root, "rental-contracts-page"],
  });
}

export function useCreateRentalContractMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: RentalContractCreateBody) => apis.createRentalContract(body),
    onSuccess: () => {
      invalidateAllRentalContractLists(qc);
    },
  });
}

export function useDuplicateRentalContractMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body?: RentalContractDuplicateBody }) =>
      apis.duplicateRentalContract(args.id, args.body),
    onSuccess: () => {
      invalidateAllRentalContractLists(qc);
    },
  });
}

export function useUpdateRentalContractMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: RentalContractUpdateBody }) =>
      apis.updateRentalContract(args.id, args.body),
    onSuccess: (_data, variables) => {
      invalidateAllRentalContractLists(qc);
      void qc.invalidateQueries({
        queryKey: rentalContractQueryKeys.rentalContract(variables.id),
      });
    },
  });
}

export function useUpdateRentalContractAdditionalFormMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: RentalContractUpdateAdditionalFormBody }) =>
      apis.updateRentalContractAdditionalForm(args.id, args.body),
    onSuccess: (_data, variables) => {
      invalidateAllRentalContractLists(qc);
      void qc.invalidateQueries({
        queryKey: rentalContractQueryKeys.rentalContract(variables.id),
      });
    },
  });
}

export function useDeleteRentalContractMutation(apis: RentalContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apis.deleteRentalContract(id),
    onSuccess: () => {
      invalidateAllRentalContractLists(qc);
    },
  });
}

import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { ContractApis } from "../api/create-contract-apis";
import { contractQueryKeys } from "../lib/contract-query-keys";
import type {
  ServiceContractCreateBody,
  ServiceContractDuplicateBody,
  ServiceContractPageRequest,
  ServiceContractUpdateAdditionalFormBody,
  ServiceContractUpdateBody,
} from "../types";

export function useServiceContractsPageableQuery(
  apis: ContractApis,
  body: ServiceContractPageRequest,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: contractQueryKeys.serviceContractsPage(body),
    queryFn: () => apis.listContractsPageable(body),
    enabled,
  });
}

export function useMaintenanceRequestFeeTypesQuery(
  apis: ContractApis,
  options: { enabled?: boolean } = {},
) {
  const { enabled = true } = options;
  return useQuery({
    queryKey: [...contractQueryKeys.root, "maintenance-request-fee-types"],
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

export function useCreateMaintenanceRequestFeeTypeMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: { organizationId?: number; name: string }) =>
      apis.createMaintenanceRequestFeeType(body),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: [...contractQueryKeys.root, "maintenance-request-fee-types"],
      });
    },
  });
}

export function useDeleteMaintenanceRequestFeeTypeMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apis.deleteMaintenanceRequestFeeType(id),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: [...contractQueryKeys.root, "maintenance-request-fee-types"],
      });
    },
  });
}

export function useUpdateMaintenanceRequestFeeTypeMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: { organizationId?: number; name: string } }) =>
      apis.updateMaintenanceRequestFeeType(args.id, args.body),
    onSuccess: () => {
      void qc.invalidateQueries({
        queryKey: [...contractQueryKeys.root, "maintenance-request-fee-types"],
      });
    },
  });
}

export function useServiceContractQuery(apis: ContractApis, id: number | null | undefined) {
  return useQuery({
    queryKey: contractQueryKeys.serviceContract(id),
    queryFn: () => apis.getContract(id!),
    enabled: id != null && id > 0,
  });
}

function invalidateAllServiceContractLists(qc: QueryClient) {
  void qc.invalidateQueries({
    queryKey: [...contractQueryKeys.root, "service-contracts-page"],
  });
}

export function useCreateServiceContractMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ServiceContractCreateBody) => apis.createContract(body),
    onSuccess: () => {
      invalidateAllServiceContractLists(qc);
    },
  });
}

export function useDuplicateServiceContractMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body?: ServiceContractDuplicateBody }) =>
      apis.duplicateContract(args.id, args.body),
    onSuccess: () => {
      invalidateAllServiceContractLists(qc);
    },
  });
}

export function useUpdateServiceContractMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: ServiceContractUpdateBody }) =>
      apis.updateContract(args.id, args.body),
    onSuccess: (_data, variables) => {
      invalidateAllServiceContractLists(qc);
      void qc.invalidateQueries({ queryKey: contractQueryKeys.serviceContract(variables.id) });
    },
  });
}

export function useUpdateContractAdditionalFormMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: ServiceContractUpdateAdditionalFormBody }) =>
      apis.updateContractAdditionalForm(args.id, args.body),
    onSuccess: (_data, variables) => {
      invalidateAllServiceContractLists(qc);
      void qc.invalidateQueries({ queryKey: contractQueryKeys.serviceContract(variables.id) });
    },
  });
}

export function useDeleteServiceContractMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apis.deleteContract(id),
    onSuccess: () => {
      invalidateAllServiceContractLists(qc);
    },
  });
}

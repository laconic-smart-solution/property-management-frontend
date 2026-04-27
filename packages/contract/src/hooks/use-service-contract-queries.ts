import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ContractApis } from "../api/create-contract-apis";
import { contractQueryKeys } from "../lib/contract-query-keys";
import type { ServiceContractCreateBody, ServiceContractUpdateBody } from "../types";

export function useServiceContractsQuery(apis: ContractApis) {
  return useQuery({
    queryKey: contractQueryKeys.serviceContracts(),
    queryFn: () => apis.listContracts(),
  });
}

export function useServiceContractQuery(apis: ContractApis, id: number | null | undefined) {
  return useQuery({
    queryKey: contractQueryKeys.serviceContract(id),
    queryFn: () => apis.getContract(id!),
    enabled: id != null && id > 0,
  });
}

export function useCreateServiceContractMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ServiceContractCreateBody) => apis.createContract(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: contractQueryKeys.serviceContracts() });
    },
  });
}

export function useUpdateServiceContractMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: ServiceContractUpdateBody }) =>
      apis.updateContract(args.id, args.body),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: contractQueryKeys.serviceContracts() });
      void qc.invalidateQueries({ queryKey: contractQueryKeys.serviceContract(variables.id) });
    },
  });
}

export function useDeleteServiceContractMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apis.deleteContract(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: contractQueryKeys.serviceContracts() });
    },
  });
}

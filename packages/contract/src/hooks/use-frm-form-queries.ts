import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ContractApis } from "../api/create-contract-apis";
import { contractQueryKeys } from "../lib/contract-query-keys";
import type { FrmFormPageRequest, FrmFormUpsertBody } from "../types";

/** First page, large size — for dropdowns (e.g. contract additional form). */
export function useFrmFormsQuery(apis: ContractApis) {
  return useQuery({
    queryKey: contractQueryKeys.frmForms(),
    queryFn: async () => {
      const { items } = await apis.listFormsPageable({
        pageNumber: 1,
        pageSize: 500,
        sortBy: "name",
        sortOrder: "ASC",
        filter: {},
      });
      return items;
    },
  });
}

export function useFrmFormsPageableQuery(apis: ContractApis, body: FrmFormPageRequest) {
  return useQuery({
    queryKey: contractQueryKeys.frmFormsPage(body),
    queryFn: () => apis.listFormsPageable(body),
  });
}

export function useFrmFormQuery(apis: ContractApis, id: number | null | undefined) {
  return useQuery({
    queryKey: contractQueryKeys.frmForm(id),
    queryFn: () => apis.getForm(id!),
    enabled: id != null && id > 0,
  });
}

export function useCreateFrmFormMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: FrmFormUpsertBody) => apis.createForm(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: contractQueryKeys.frmForms() });
      void qc.invalidateQueries({
        queryKey: [...contractQueryKeys.root, "frm-forms-page"],
      });
    },
  });
}

export function useUpdateFrmFormMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: { id: number; body: FrmFormUpsertBody }) =>
      apis.updateForm(args.id, args.body),
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: contractQueryKeys.frmForms() });
      void qc.invalidateQueries({
        queryKey: [...contractQueryKeys.root, "frm-forms-page"],
      });
      void qc.invalidateQueries({ queryKey: contractQueryKeys.frmForm(variables.id) });
    },
  });
}

export function useDeleteFrmFormMutation(apis: ContractApis) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => apis.deleteForm(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: contractQueryKeys.frmForms() });
      void qc.invalidateQueries({
        queryKey: [...contractQueryKeys.root, "frm-forms-page"],
      });
    },
  });
}

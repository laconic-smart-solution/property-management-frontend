import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@tenant-management/shared/api/extract-api-error-message";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";
import { tnntLeaseContractService } from "@tenant-management/shared/services/tnnt-lease-contract.service";
import type {
  LeaseContractStatusDto,
  TnntLeaseContractCreateRequest,
  TnntLeaseContractPageRequest,
  TnntLeaseContractUpdateRequest,
} from "@tenant-management/shared/types/tnnt-api.types";

export const useCreateTnntLeaseContract = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TnntLeaseContractCreateRequest) =>
      tnntLeaseContractService.create(body),
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: tnntKeys.contracts.all() });
      if (data.id != null) {
        void qc.setQueryData(tnntKeys.contracts.detail(data.id), data);
      }
      showToast.success({ title: "Lease contract created" });
    },
  });
};

export const useUpdateTnntLeaseContract = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      body,
    }: {
      id: number;
      body: TnntLeaseContractUpdateRequest;
    }) => tnntLeaseContractService.update(id, body),
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: tnntKeys.contracts.all() });
      if (data.id != null) {
        void qc.setQueryData(tnntKeys.contracts.detail(data.id), data);
      }
      showToast.success({ title: "Lease contract updated" });
    },
  });
};

export const useUpdateTnntLeaseContractStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: number; status: LeaseContractStatusDto }) =>
      tnntLeaseContractService.updateStatus(id, { status }),
    onSuccess: (data) => {
      void qc.invalidateQueries({ queryKey: tnntKeys.contracts.all() });
      if (data.id != null) {
        void qc.setQueryData(tnntKeys.contracts.detail(data.id), data);
      }
      showToast.success({ title: "Contract status updated" });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not update contract status",
        description: extractApiErrorMessage(error),
      });
    },
  });
};

export const useTnntLeaseContract = (
  id: number | undefined,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: tnntKeys.contracts.detail(id ?? -1),
    queryFn: () => tnntLeaseContractService.getById(id!),
    enabled: enabled && id != null && Number.isFinite(id),
  });
};

export const useTnntLeaseContractsPage = (
  body: TnntLeaseContractPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: tnntKeys.contracts.page(JSON.stringify(body)),
    queryFn: () => tnntLeaseContractService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

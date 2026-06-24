import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";
import { tnntCustomerService } from "@tenant-management/shared/services/tnnt-customer.service";
import { lilyUserService } from "@tenant-management/shared/services/lily-user.service";
import type { LilyUserChangeCredentialsRequest } from "@tenant-management/shared/types/lily-user.types";
import type {
  TnntCustomerCreateRequest,
  TnntCustomerPageRequest,
  TnntCustomerUpdateRequest,
} from "@tenant-management/shared/types/tnnt-api.types";

export const useTnntCustomersPage = (
  body: TnntCustomerPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: tnntKeys.customers.page(JSON.stringify(body)),
    queryFn: () => tnntCustomerService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const useTnntCustomer = (
  id: number | undefined,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: tnntKeys.customers.detail(id ?? -1),
    queryFn: () => tnntCustomerService.getById(id!),
    enabled: enabled && id !== undefined && Number.isFinite(id),
  });
};

export const useCreateTnntCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TnntCustomerCreateRequest) => tnntCustomerService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      showToast.success({ title: "Tenant created" });
    },
  });
};

export const useUpdateTnntCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: number; body: TnntCustomerUpdateRequest }) =>
      tnntCustomerService.update(id, body),
    onSuccess: (_data, { id }) => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.detail(id) });
      showToast.success({ title: "Tenant updated" });
    },
  });
};

export const useChangeUserCredentials = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      body,
    }: {
      userId: number;
      body: LilyUserChangeCredentialsRequest;
    }) => lilyUserService.changeCredentials(userId, body),
    onSuccess: (_data, { userId }) => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.detail(userId) });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not update login details",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
};

export const useUpdateUserRole = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, roleId }: { userId: number; roleId: number }) =>
      lilyUserService.updateRole(userId, { roleId }),
    onSuccess: (_data, { userId }) => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.detail(userId) });
      showToast.success({ title: "Role updated" });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not update role",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
};

export const useVerifyUserOtp = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: number) => lilyUserService.verifyOtp(userId),
    onSuccess: (_data, userId) => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.detail(userId) });
      showToast.success({ title: "OTP verified" });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not verify OTP",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
};

export const useDeleteTnntCustomer = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => tnntCustomerService.delete(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      showToast.success({ title: "User deleted" });
    },
  });
};

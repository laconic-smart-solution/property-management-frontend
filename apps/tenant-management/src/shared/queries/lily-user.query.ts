import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";
import { extractApiErrorMessage } from "@tenant-management/shared/api/extract-api-error-message";
import { lilyUserService } from "@tenant-management/shared/services/lily-user.service";
import type {
  LilyAddUserToOrganizationRequest,
  LilyUserCreateRequest,
  LilyUserPageRequest,
} from "@tenant-management/shared/types/lily-user.types";

export const useLilyUsersPage = (
  body: LilyUserPageRequest,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: tnntKeys.lilyUsers.page(JSON.stringify(body)),
    queryFn: () => lilyUserService.page(body),
    enabled,
    placeholderData: keepPreviousData,
  });
};

export const useLilyUser = (
  id: number | undefined,
  options: { enabled?: boolean } = {},
) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: tnntKeys.lilyUsers.detail(id ?? -1),
    queryFn: () => lilyUserService.getById(id!),
    enabled: enabled && id != null && Number.isFinite(id),
  });
};

export const useCreateLilyUser = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: LilyUserCreateRequest) => lilyUserService.create(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      void qc.invalidateQueries({ queryKey: tnntKeys.lilyUsers.all() });
      showToast.success({ title: "User created" });
    },
    onError: (e: unknown) => {
      showToast.error({
        title: "Could not create user",
        description: extractApiErrorMessage(e),
      });
    },
  });
};

export const useAddLilyUserToOrganization = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: LilyAddUserToOrganizationRequest) =>
      lilyUserService.addUserToOrganization(body),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: tnntKeys.customers.all() });
      void qc.invalidateQueries({ queryKey: tnntKeys.lilyUsers.all() });
      showToast.success({ title: "User added to organization" });
    },
    onError: (e: unknown) => {
      showToast.error({
        title: "Could not add user to organization",
        description: extractApiErrorMessage(e),
      });
    },
  });
};


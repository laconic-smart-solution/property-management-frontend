import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { showToast } from "@repo/ui";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerAccountService } from "@customer-app/shared/services/customer-account.service";
import type {
  ChangeCredentialsRequest,
  MeProfile,
} from "@customer-app/shared/types/customer-account.types";

export const useMyProfile = (options: { enabled?: boolean } = {}) => {
  const { enabled = true } = options;
  return useQuery({
    queryKey: customerKeys.account.profile(),
    queryFn: () => customerAccountService.getMyProfile(),
    enabled,
    staleTime: 60_000,
  });
};

export const useUpdateESignImage = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (eSignImageUrl: string) =>
      customerAccountService.updateESignImage(eSignImageUrl),
    onSuccess: (profile: MeProfile) => {
      qc.setQueryData(customerKeys.account.profile(), profile);
      showToast.success({ title: "E-sign image saved" });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not save e-sign image",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
};

export const useChangeCredentials = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ChangeCredentialsRequest) =>
      customerAccountService.changeCredentials(body),
    onSuccess: (profile: MeProfile) => {
      qc.setQueryData(customerKeys.account.profile(), profile);
      void qc.invalidateQueries({ queryKey: customerKeys.account.profile() });
      showToast.success({
        title: "Account updated",
        description: "Sign in again to refresh your session.",
      });
    },
    onError: (error: unknown) => {
      showToast.error({
        title: "Could not update account",
        description:
          error instanceof Error ? error.message : "Please try again.",
      });
    },
  });
};

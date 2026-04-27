import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { tnntKeys } from "@tenant-management/shared/queries/tnnt.query-keys";
import { lilyUserService } from "@tenant-management/shared/services/lily-user.service";
import type { LilyUserPageRequest } from "@tenant-management/shared/types/lily-user.types";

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


import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { readOrganizationIdFromCookie } from "@repo/auth-shared";
import {
  fetchRoleWorkspaceLayout,
  fetchWorkspaceWidgets,
  saveRoleWorkspaceLayout,
  type ApiWorkspaceLayoutItem,
  type SaveWorkspaceLayoutItemInput,
} from "@workspace/shared/services/workspace-layout.service";

export function useWorkspaceWidgetsQuery() {
  return useQuery({
    queryKey: ["workspace", "widgets"],
    queryFn: fetchWorkspaceWidgets,
    staleTime: 60_000,
  });
}

export function useRoleWorkspaceLayoutQuery(
  roleId?: number | null,
  organizationId?: number | null,
) {
  const cookieOrgRaw = readOrganizationIdFromCookie();
  const effectiveOrgId =
    organizationId != null
      ? organizationId
      : cookieOrgRaw && !Number.isNaN(Number(cookieOrgRaw))
        ? Number(cookieOrgRaw)
        : null;

  return useQuery({
    queryKey: ["workspace", "layout", roleId, effectiveOrgId],
    queryFn: () =>
      roleId ? fetchRoleWorkspaceLayout(roleId, effectiveOrgId) : Promise.resolve([]),
    enabled: Boolean(roleId),
    staleTime: 30_000,
  });
}

export function useSaveWorkspaceLayoutMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      roleId,
      items,
      organizationId,
    }: {
      roleId: number;
      items: SaveWorkspaceLayoutItemInput[];
      organizationId?: number | null;
    }) => saveRoleWorkspaceLayout(roleId, items, organizationId),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["workspace", "layout", variables.roleId],
      });
    },
  });
}

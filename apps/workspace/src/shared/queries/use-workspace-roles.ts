import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ADMIN_ORGANIZATION_SELECTION_CHANGED,
  readOrganizationIdFromCookie,
} from "@repo/auth-shared";
import {
  fetchOrganizationRoles,
  type RoleSummaryItem,
} from "@workspace/shared/services/workspace-roles.service";

export function useWorkspaceRoles() {
  const [cookieOrgId, setCookieOrgId] = useState<string>(
    () => readOrganizationIdFromCookie() ?? "",
  );

  useEffect(() => {
    const onOrgChanged = () => {
      setCookieOrgId(readOrganizationIdFromCookie() ?? "");
    };

    window.addEventListener(ADMIN_ORGANIZATION_SELECTION_CHANGED, onOrgChanged);
    return () => {
      window.removeEventListener(
        ADMIN_ORGANIZATION_SELECTION_CHANGED,
        onOrgChanged,
      );
    };
  }, []);

  const numericOrgId =
    cookieOrgId.trim() && !Number.isNaN(Number(cookieOrgId))
      ? Number(cookieOrgId)
      : null;

  const query = useQuery<RoleSummaryItem[]>({
    queryKey: ["workspace", "roles", numericOrgId],
    queryFn: () => fetchOrganizationRoles(numericOrgId),
    staleTime: 30_000,
  });

  return {
    ...query,
    roles: query.data ?? [],
    organizationId: numericOrgId,
  };
}

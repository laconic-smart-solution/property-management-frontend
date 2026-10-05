import axios from "axios";
import { appEnv } from "@repo/config/public-env";
import {
  getAccessToken,
  readOrganizationIdFromCookie,
  X_ORGANIZATION_ID_HEADER,
} from "@repo/auth-shared";

export type RoleSummaryItem = {
  id: number;
  name: string;
  systemRole?: boolean;
  organizationId?: number | null;
};

export async function fetchOrganizationRoles(
  organizationId?: number | null,
): Promise<RoleSummaryItem[]> {
  const token = getAccessToken();
  const rawCookieOrg = readOrganizationIdFromCookie();
  const effectiveOrgId =
    organizationId != null
      ? organizationId
      : rawCookieOrg && !Number.isNaN(Number(rawCookieOrg))
        ? Number(rawCookieOrg)
        : null;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (effectiveOrgId != null) {
    headers[X_ORGANIZATION_ID_HEADER] = String(effectiveOrgId);
  }

  try {
    const res = await axios.post<{
      success: boolean;
      data: RoleSummaryItem[];
      message?: string;
    }>(
      `${appEnv.lilyApiOrigin.replace(/\/$/, "")}/api/v1/roles/pageable`,
      {
        pageNumber: 1,
        pageSize: 500,
        sortBy: "name",
        sortOrder: "ASC",
        filter:
          effectiveOrgId != null ? { organizationId: effectiveOrgId } : {},
      },
      { headers },
    );

    if (res.data && Array.isArray(res.data.data)) {
      return res.data.data;
    }
    return [];
  } catch (err) {
    console.error("Failed to fetch organization roles:", err);
    return [];
  }
}

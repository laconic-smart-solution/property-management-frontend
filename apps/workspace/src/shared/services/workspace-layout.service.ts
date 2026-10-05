import axios from "axios";
import { baseURL } from "@repo/config/public-env";
import {
  getAccessToken,
  readOrganizationIdFromCookie,
  X_ORGANIZATION_ID_HEADER,
} from "@repo/auth-shared";

export type ApiWidget = {
  id: number;
  widgetKey: string;
  name: string;
  domain: string;
  width: number;
  height: number;
  permissionCode?: string;
};

export type ApiWorkspaceLayoutItem = {
  id: number;
  widgetId: number;
  widgetKey: string;
  name: string;
  domain: string;
  xAxis: number;
  yAxis: number;
  width: number;
  height: number;
  variant?: string;
  permissionCode?: string;
};

export type SaveWorkspaceLayoutItemInput = {
  widgetId?: number;
  widgetKey?: string;
  xAxis: number;
  yAxis: number;
  width?: number;
  height?: number;
  variant?: string;
};

function getAuthHeaders(organizationId?: number | null): Record<string, string> {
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
  return headers;
}

export async function fetchWorkspaceWidgets(): Promise<ApiWidget[]> {
  try {
    const res = await axios.get<{
      success: boolean;
      data: ApiWidget[];
    }>(`${baseURL}/api/v1/workspace/widgets`, {
      headers: getAuthHeaders(),
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch (err) {
    console.error("Failed to fetch workspace widgets from backend:", err);
    return [];
  }
}

export async function fetchRoleWorkspaceLayout(
  roleId: number,
  organizationId?: number | null,
): Promise<ApiWorkspaceLayoutItem[]> {
  if (!roleId) return [];
  try {
    const res = await axios.get<{
      success: boolean;
      data: ApiWorkspaceLayoutItem[];
    }>(`${baseURL}/api/v1/workspace/layout`, {
      params: {
        roleId,
        ...(organizationId != null ? { organizationId } : {}),
      },
      headers: getAuthHeaders(organizationId),
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch (err) {
    console.error("Failed to fetch role workspace layout from backend:", err);
    return [];
  }
}

export async function saveRoleWorkspaceLayout(
  roleId: number,
  items: SaveWorkspaceLayoutItemInput[],
  organizationId?: number | null,
): Promise<ApiWorkspaceLayoutItem[]> {
  const headers = getAuthHeaders(organizationId);
  const res = await axios.post<{
    success: boolean;
    data: ApiWorkspaceLayoutItem[];
  }>(
    `${baseURL}/api/v1/workspace/layout`,
    {
      roleId,
      organizationId: organizationId ?? undefined,
      items,
    },
    { headers },
  );

  return Array.isArray(res.data?.data) ? res.data.data : [];
}

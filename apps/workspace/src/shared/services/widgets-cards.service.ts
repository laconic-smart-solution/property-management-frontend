import axios from "axios";
import { baseURL } from "@repo/config/public-env";
import {
  getAccessToken,
  readOrganizationIdFromCookie,
  X_ORGANIZATION_ID_HEADER,
} from "@repo/auth-shared";

export type WidgetCardResponse = {
  permission: string;
  name: string;
  widgetType: string;
  data: any;
};

export type WidgetCardsFilter = {
  from?: string;
  to?: string;
  customerId?: number | string;
  itemTypes?: string[];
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

export async function fetchWidgetsCards(
  filter?: WidgetCardsFilter,
  organizationId?: number | null,
): Promise<WidgetCardResponse[]> {
  try {
    const headers = getAuthHeaders(organizationId);
    let res;
    if (filter && (filter.from || filter.to || filter.customerId || (filter.itemTypes && filter.itemTypes.length > 0))) {
      res = await axios.post<{
        success: boolean;
        data: WidgetCardResponse[];
      }>(`${baseURL}/api/v1/widgets/cards`, filter, { headers });
    } else {
      res = await axios.get<{
        success: boolean;
        data: WidgetCardResponse[];
      }>(`${baseURL}/api/v1/widgets/cards`, { headers });
    }
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch (err) {
    console.error("Failed to fetch widgets cards from /api/v1/widgets/cards:", err);
    return [];
  }
}

import { lilyMeApiClient } from "./lily-me-permissions-client";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

/**
 * Fetch list of pinned analytics widget IDs for current user from backend.
 */
export async function fetchMyPinnedAnalytics(): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.get<ApiEnvelope<string[]>>("/me/pinned-analytics");
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to fetch pinned analytics from backend:", error);
    return [];
  }
}

/**
 * Save / replace entire list of pinned analytics widget IDs in backend.
 */
export async function updateMyPinnedAnalytics(widgetIds: string[]): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.put<ApiEnvelope<string[]>>("/me/pinned-analytics", {
      widgetIds,
    });
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to update pinned analytics in backend:", error);
    return widgetIds;
  }
}

/**
 * Add a single analytics widget ID to current user's pinned dashboard.
 */
export async function addMyPinnedWidget(widgetId: string): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.post<ApiEnvelope<string[]>>(
      `/me/pinned-analytics/${encodeURIComponent(widgetId)}`,
    );
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to add pinned widget in backend:", error);
    return [];
  }
}

/**
 * Remove a single analytics widget ID from current user's pinned dashboard.
 */
export async function removeMyPinnedWidget(widgetId: string): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.delete<ApiEnvelope<string[]>>(
      `/me/pinned-analytics/${encodeURIComponent(widgetId)}`,
    );
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to remove pinned widget in backend:", error);
    return [];
  }
}

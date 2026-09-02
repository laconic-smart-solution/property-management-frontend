import { lilyMeApiClient } from "@repo/admin-access";

type ApiEnvelope<T> = {
  success: boolean;
  message?: string;
  data: T;
};

/**
 * Fetch list of favorite module slugs for the current user from backend.
 */
export async function fetchMyFavoriteModules(): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.get<ApiEnvelope<string[]>>("/me/favorite-modules");
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to fetch favorite modules from backend:", error);
    return [];
  }
}

/**
 * Save / replace entire list of favorite module slugs in backend.
 */
export async function updateMyFavoriteModules(moduleSlugs: string[]): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.put<ApiEnvelope<string[]>>("/me/favorite-modules", {
      moduleSlugs,
    });
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to update favorite modules in backend:", error);
    return moduleSlugs;
  }
}

/**
 * Add a single favorite module slug in backend.
 */
export async function addMyFavoriteModule(moduleSlug: string): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.post<ApiEnvelope<string[]>>(
      `/me/favorite-modules/${encodeURIComponent(moduleSlug)}`,
    );
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to add favorite module in backend:", error);
    return [];
  }
}

/**
 * Remove a single favorite module slug in backend.
 */
export async function removeMyFavoriteModule(moduleSlug: string): Promise<string[]> {
  try {
    const res = await lilyMeApiClient.delete<ApiEnvelope<string[]>>(
      `/me/favorite-modules/${encodeURIComponent(moduleSlug)}`,
    );
    const list = res.data?.data;
    return Array.isArray(list) ? list : [];
  } catch (error) {
    console.warn("Failed to remove favorite module in backend:", error);
    return [];
  }
}

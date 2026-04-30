import { extractStoredFileName } from "@repo/document-manager";
import { prtyUnitImageService } from "@property-management/shared/services/prty-unit-image.service";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  loadExploreSpaceById,
  loadExploreSpaces,
} from "@customer-app/features/explore/lib/explore-spaces";

export const customerExploreService = {
  listSpaces: async (): Promise<ExploreSpace[]> => loadExploreSpaces(),

  /**
   * Stored file keys for unit images (sorted by `sortOrder`), for authenticated blob downloads.
   * Do not use as plain `img` URLs — render with `ExploreUnitImageFromStoredKey` or `downloadFileBlob`.
   */
  getUnitImageStoredKeys: async (
    unitId: string | undefined,
  ): Promise<string[]> => {
    if (!unitId) return [];
    const numericId = Number(unitId);
    if (!Number.isFinite(numericId)) return [];

    const imagesPage = await prtyUnitImageService.page({
      pageNumber: 1,
      pageSize: 200,
      sortBy: "sortOrder",
      sortOrder: "ASC",
      filter: { unitId: numericId },
    });

    return imagesPage.data
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((image) =>
        image.filePath ? extractStoredFileName(image.filePath) : "",
      )
      .filter((k): k is string => Boolean(k));
  },

  /** First image stored key per unit id (parallel requests; for grid thumbnails). */
  getUnitFirstStoredKeyMap: async (
    unitIds: string[],
  ): Promise<Record<string, string>> => {
    const unique = [...new Set(unitIds.map((id) => id.trim()).filter(Boolean))];
    const entries = await Promise.all(
      unique.map(async (id) => {
        const keys = await customerExploreService.getUnitImageStoredKeys(id);
        return [id, keys[0] ?? ""] as const;
      }),
    );
    return Object.fromEntries(entries.filter(([, key]) => Boolean(key)));
  },

  getSpaceById: async (
    unitId: string | undefined,
  ): Promise<ExploreSpace | undefined> => loadExploreSpaceById(unitId),
};

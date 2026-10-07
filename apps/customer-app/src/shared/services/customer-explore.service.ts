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
      pageSize: 20,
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

  /** First image stored key per unit id, limited concurrency. */
  getUnitFirstStoredKeyMap: async (
    unitIds: string[],
  ): Promise<Record<string, string>> => {
    const unique = [...new Set(unitIds.map((id) => id.trim()).filter(Boolean))];
    const out: Record<string, string> = {};
    const concurrency = 4;
    for (let i = 0; i < unique.length; i += concurrency) {
      const chunk = unique.slice(i, i + concurrency);
      const entries = await Promise.all(
        chunk.map(async (id) => {
          const numericId = Number(id);
          if (!Number.isFinite(numericId)) return [id, ""] as const;
          const imagesPage = await prtyUnitImageService.page({
            pageNumber: 1,
            pageSize: 1,
            sortBy: "sortOrder",
            sortOrder: "ASC",
            filter: { unitId: numericId },
          });
          const first = imagesPage.data[0];
          const key = first?.filePath
            ? extractStoredFileName(first.filePath)
            : "";
          return [id, key] as const;
        }),
      );
      for (const [id, key] of entries) {
        if (key) out[id] = key;
      }
    }
    return out;
  },

  getSpaceById: async (
    unitId: string | undefined,
  ): Promise<ExploreSpace | undefined> => loadExploreSpaceById(unitId),
};

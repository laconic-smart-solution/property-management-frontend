import { getAccessToken } from "@repo/auth-shared";
import { appEnv } from "@repo/config/public-env";
import {
  createDocumentApis,
  extractStoredFileName,
} from "@repo/document-manager";
import { prtyUnitImageService } from "@property-management/shared/services/prty-unit-image.service";
import type { ExploreSpace } from "@customer-app/features/explore/lib/explore-spaces";
import {
  loadExploreSpaceById,
  loadExploreSpaces,
} from "@customer-app/features/explore/lib/explore-spaces";

const documentApis = createDocumentApis({
  fileApiOrigin: appEnv.fileApiOrigin,
  docuApiOrigin: appEnv.docuApiOrigin,
  getAccessToken: () => getAccessToken() ?? undefined,
});

export const customerExploreService = {
  listSpaces: async (): Promise<ExploreSpace[]> => loadExploreSpaces(),

  /** First image URL per unit id (parallel requests; for grid thumbnails). */
  getUnitFirstImageUrlMap: async (
    unitIds: string[],
  ): Promise<Record<string, string>> => {
    const unique = [...new Set(unitIds.map((id) => id.trim()).filter(Boolean))];
    const entries = await Promise.all(
      unique.map(async (id) => {
        const urls = await customerExploreService.getUnitImageUrls(id);
        return [id, urls[0] ?? ""] as const;
      }),
    );
    return Object.fromEntries(entries.filter(([, url]) => Boolean(url)));
  },

  getSpaceById: async (
    unitId: string | undefined,
  ): Promise<ExploreSpace | undefined> => loadExploreSpaceById(unitId),

  getUnitImageUrls: async (unitId: string | undefined): Promise<string[]> => {
    if (!unitId) return [];
    const numericId = Number(unitId);
    if (!Number.isFinite(numericId)) return [];

    const [imagesPage, documents] = await Promise.all([
      prtyUnitImageService.page({
        pageNumber: 1,
        pageSize: 200,
        sortBy: "sortOrder",
        sortOrder: "ASC",
        filter: { unitId: numericId },
      }),
      documentApis.listDocuments("UNIT", numericId).catch(() => []),
    ]);

    const docsById = new Map<number, string>();
    for (const doc of documents) {
      if (doc.id == null) continue;
      const stored = extractStoredFileName(doc.filePath);
      if (!stored) continue;
      docsById.set(
        doc.id,
        `${appEnv.fileApiOrigin}/api/v1/image/file?image=${encodeURIComponent(stored)}`,
      );
    }

    return imagesPage.data
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((image) =>
        image.docuDocumentId ? docsById.get(image.docuDocumentId) : undefined,
      )
      .filter((url): url is string => Boolean(url));
  },
};

import type { DocuPageableRequest, EntityType } from "./types";

export const documentManagerKeys = {
  all: ["document-manager", "documents"] as const,
  entity: (entityType: EntityType, entityId: number) =>
    [...documentManagerKeys.all, entityType, entityId] as const,
  /** Full key for a pageable list fetch (must match `useDocumentsPageable`). */
  pageable: (req: DocuPageableRequest) =>
    [
      ...documentManagerKeys.entity(
        req.filter.entityType,
        req.filter.entityId,
      ),
      "pageable",
      req.pageNumber,
      req.pageSize,
      req.sortBy ?? "",
      req.sortOrder ?? "",
      req.filter.documentType ?? "ALL",
      req.filter.fileName ?? "",
    ] as const,
};

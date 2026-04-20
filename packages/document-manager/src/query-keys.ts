import type { DocuPageableRequest, EntityType } from "./types";

export const documentManagerKeys = {
  all: ["document-manager"] as const,
  documents: ["document-manager", "documents"] as const,
  folders: ["document-manager", "folders"] as const,
  entity: (entityType: EntityType, entityId: number) =>
    [...documentManagerKeys.documents, entityType, entityId] as const,
  folderEntity: (entityType: EntityType, entityId: number) =>
    [...documentManagerKeys.folders, entityType, entityId] as const,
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
      req.filter.folderId ?? "ROOT",
      req.filter.documentType ?? "ALL",
      req.filter.fileName ?? "",
    ] as const,
};

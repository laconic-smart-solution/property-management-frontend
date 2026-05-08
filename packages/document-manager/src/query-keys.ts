import type {
  DocuFolderPageableRequest,
  DocuPageableRequest,
  EntityType,
} from "./types";

export const documentManagerKeys = {
  all: ["document-manager"] as const,
  /** Code-value document types (aggregated from `POST /api/v1/code-value-types/pageable`). */
  documentTypeCodes: (prtyApiOrigin: string) =>
    [...documentManagerKeys.all, "document-type-codes", prtyApiOrigin] as const,
  /** Infinite search document types (`POST …/code-value-types/pageable`, category DOCUMENT_TYPE). */
  documentTypeInfinite: (prtyApiOrigin: string, search: string) =>
    [
      ...documentManagerKeys.all,
      "document-type-infinite",
      prtyApiOrigin,
      search,
    ] as const,
  documents: ["document-manager", "documents"] as const,
  folders: ["document-manager", "folders"] as const,
  entity: (entityType: EntityType, entityId: number) =>
    [...documentManagerKeys.documents, entityType, entityId] as const,
  folderEntity: (entityType: EntityType, entityId: number) =>
    [...documentManagerKeys.folders, entityType, entityId] as const,
  folderPageable: (req: DocuFolderPageableRequest) =>
    [
      ...documentManagerKeys.folderEntity(
        req.filter.entityType,
        req.filter.entityId,
      ),
      "pageable",
      req.pageNumber,
      req.pageSize,
      req.sortBy ?? "",
      req.sortOrder ?? "",
      req.filter.parentFolderId ?? "ROOT",
      req.filter.folderName ?? "",
    ] as const,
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
  distinctEntityIds: (
    entityType: string,
    pageNumber: number,
    pageSize: number,
  ) =>
    [
      ...documentManagerKeys.all,
      "distinct-entity-ids",
      entityType,
      pageNumber,
      pageSize,
    ] as const,
};

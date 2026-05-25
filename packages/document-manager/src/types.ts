export type EntityType =
  | "UNIT"
  | "BUILDING"
  | "PROJECT"
  | "CUSTOMER"
  | "USER_DOCUMENT"
  | "CONTRACT"
  | "ASSET"
  | "TICKET"
  | "FLOOR"
  | "SERVICE_OFFER"
  | "CUSTOMER_BOOKING"
  | "OTHER";

export type DocumentType =
  | "ID_CARD"
  | "PASSPORT"
  | "REGISTRATION"
  | "CONTRACT"
  | "FLOOR_PLAN"
  | "PHOTO"
  | "REPORT"
  | "OTHER";

/** Dropdown row built from `POST /api/v1/code-value-types/pageable` (category DOCUMENT_TYPE). */
export type DocumentTypeOption = {
  /** Code-value `type` string sent as `documentType` when creating documents. */
  value: string;
  label: string;
  /** CSS color for filter/upload dot (from API `color`). */
  color: string;
};

export const ALL_DOCUMENT_TYPES: DocumentType[] = [
  "ID_CARD",
  "PASSPORT",
  "REGISTRATION",
  "CONTRACT",
  "FLOOR_PLAN",
  "PHOTO",
  "REPORT",
  "OTHER",
];

export type DocuDocumentDto = {
  id: number;
  entityType: EntityType | string;
  entityId: number;
  folderId?: number | null;
  documentType: DocumentType | string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  uploadedAt?: string | null;
  uploadedBy?: string | null;
  expiryDate?: string | null;
};

export type CreateDocuDocumentRequest = {
  entityType: EntityType;
  entityId: number;
  folderId?: number | null;
  /** Code-value `type` string for category `DOCUMENT_TYPE`, or legacy enum value. */
  documentType: string;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  expiryDate?: string | null;
  uploadedBy?: string;
};

export type MoveDocuDocumentFolderRequest = {
  folderId?: number | null;
};

export type ImageUploadResult = {
  originalFileName: string;
  storedFileName: string;
  /** Storage key for lily/file-service download (`GET …/image/file?image=`). */
  relativePath: string;
  fileUrl: string;
};

export type SortOrder = "ASC" | "DESC";

/** Filter object inside the documents pageable request body. */
export type DocuDocumentsPageableFilter = {
  entityType: EntityType;
  entityId: number;
  folderId?: number;
  documentType?: string;
  /** Search / match on original file name (maps UI search input). */
  fileName?: string;
};

export type DocuFolderDto = {
  id: number;
  entityType: EntityType | string;
  entityId: number;
  parentFolderId?: number | null;
  folderName: string;
  folderPath?: string | null;
  accessType?: DocuFolderAccessType;
  roleIds?: number[];
  totalDocumentCount?: number;
  /** Lily user id of the creator (for edit affordance). */
  createdBy?: number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type DocuFolderAccessType = "PUBLIC" | "PRIVATE" | "SHARED";

export type CreateDocuFolderRequest = {
  entityType: EntityType;
  entityId: number;
  parentFolderId?: number | null;
  folderName: string;
  accessType?: DocuFolderAccessType;
  roleIds?: number[];
  createdBy?: string;
};

export type UpdateDocuFolderRequest = {
  entityType: EntityType;
  entityId: number;
  parentFolderId?: number | null;
  folderName: string;
  accessType?: DocuFolderAccessType;
  roleIds?: number[];
};

export type RoleOption = {
  id: number;
  name: string;
};

/** Filter object inside the folders pageable request body. */
export type DocuFoldersPageableFilter = {
  entityType: EntityType;
  entityId: number;
  parentFolderId?: number | null;
  folderName?: string;
};

/**
 * POST body for `/api/docu/v1/documents/pageable`.
 * `pageNumber` is **1-based** (matches `usePagination` / URL `page`).
 */
export type DocuPageableRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  filter: DocuDocumentsPageableFilter;
};

/** POST body for `/api/docu/v1/folders/pageable`. */
export type DocuFolderPageableRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  filter: DocuFoldersPageableFilter;
};

export type DocuPageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

/** Response payload shape used by the documents pageable endpoint. */
export type DocuPageResult<T> = {
  data: T[];
  meta: DocuPageMeta;
};

export type UploadQueueItem = {
  id: string;
  raw: File;
  status: "waiting" | "uploading" | "done" | "error";
  progress: number;
  errorMessage?: string;
};

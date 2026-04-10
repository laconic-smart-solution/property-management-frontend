export type EntityType =
  | "UNIT"
  | "BUILDING"
  | "PROJECT"
  | "CUSTOMER"
  | "CONTRACT"
  | "ASSET"
  | "TICKET"
  | "FLOOR"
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
  documentType: DocumentType;
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  expiryDate?: string | null;
  uploadedBy?: string;
};

export type ImageUploadResult = {
  originalFileName: string;
  storedFileName: string;
  fileUrl: string;
};

export type SortOrder = "ASC" | "DESC";

/** Filter object inside the documents pageable request body. */
export type DocuDocumentsPageableFilter = {
  entityType: EntityType;
  entityId: number;
  documentType?: DocumentType;
  /** Search / match on original file name (maps UI search input). */
  fileName?: string;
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

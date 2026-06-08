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

export type SortOrder = "ASC" | "DESC";

/** Note row returned by the lily backend (`/api/v1/notes`). */
export type NoteDto = {
  id: number;
  entityType: EntityType | string;
  entityId: number;
  title?: string | null;
  /** Sanitized rich-text HTML body (TipTap output). */
  contentHtml?: string | null;
  /** Plain-text projection of {@link contentHtml} for previews/search. */
  contentText?: string | null;
  color?: string | null;
  pinned: boolean;
  createdByUserId?: number | null;
  createdByName?: string | null;
  createdByEmail?: string | null;
  updatedByUserId?: number | null;
  updatedByName?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
};

export type CreateNoteRequest = {
  entityType: EntityType;
  entityId: number;
  title?: string | null;
  contentHtml?: string | null;
  contentText?: string | null;
  color?: string | null;
  pinned?: boolean;
  createdByUserId?: number | null;
};

export type UpdateNoteRequest = {
  entityType: EntityType;
  entityId: number;
  title?: string | null;
  contentHtml?: string | null;
  contentText?: string | null;
  color?: string | null;
  pinned?: boolean;
  updatedByUserId?: number | null;
};

export type NotesPageableFilter = {
  entityType: EntityType;
  entityId: number;
  createdByUserId?: number;
  pinned?: boolean;
  /** Title contains (case-insensitive). */
  title?: string;
};

/** POST body for `/api/v1/notes/pageable`. `pageNumber` is 1-based. */
export type NotePageableRequest = {
  pageNumber: number;
  pageSize: number;
  sortBy?: string;
  sortOrder?: SortOrder;
  filter: NotesPageableFilter;
};

export type NotePageMeta = {
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
};

export type NotePageResult<T> = {
  data: T[];
  meta: NotePageMeta;
};

export type RoleOption = {
  id: number;
  name: string;
};

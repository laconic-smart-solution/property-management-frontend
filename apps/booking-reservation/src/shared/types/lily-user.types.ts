/** Lily `POST /users/pageable` filter (subset). */
export type LilyUserPageFilter = {
  email?: string;
  username?: string;
};

export type LilyUserPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: LilyUserPageFilter;
};

export type LilyUserDto = {
  id: number;
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  authServerUserId?: string | null;
  roleName?: string;
};

export type LilyPageMeta = {
  totalElements?: number;
  pageNumber?: number;
  pageSize?: number;
  totalPages?: number;
};

export type LilyApiEnvelope<T> = {
  success: boolean;
  code: number;
  message: string;
  data: T;
  meta?: LilyPageMeta;
};

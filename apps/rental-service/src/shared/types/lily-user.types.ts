/** Matches OpenAPI `LilyUserDto` / `GET /users/{id}` row. */
export type LilyUserDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number;
  roleId?: number;
  roleName?: string;
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
  authServerUserId?: string;
  profilePhotoUrl?: string;
};

/** OpenAPI `LilyUserFilter` — `POST /users/pageable`. */
export type LilyUserFilter = {
  organizationId?: number;
  email?: string;
  username?: string;
  firstName?: string;
  lastName?: string;
};

/** OpenAPI `LilyUserPageRequest`. */
export type LilyUserPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: LilyUserFilter;
};

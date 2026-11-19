/** Mirrors `OrganizationDto` in OpenAPI. */
export type OrganizationDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  name: string;
  code?: string;
  companyTaxId?: string | null;
  registeredAddress?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  logoUrl?: string | null;
  stampImageUrl?: string | null;
  signatoryName?: string | null;
  signatoryNameEn?: string | null;
};

/** `POST /api/v1/organizations` — see OpenAPI `OrganizationCreateRequest`. */
export type OrganizationCreateRequest = {
  name: string;
  code: string;
  companyTaxId?: string | null;
  registeredAddress?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  logoUrl?: string | null;
  stampImageUrl?: string | null;
  signatoryName?: string | null;
  signatoryNameEn?: string | null;
  /** Module ids to auto-map after the organization is created (may be empty). */
  moduleIds?: number[];
};

/** `PUT /api/v1/organizations/{id}` — see OpenAPI `OrganizationUpdateRequest`. */
export type OrganizationUpdateRequest = {
  name: string;
  code: string;
  companyTaxId?: string | null;
  registeredAddress?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  logoUrl?: string | null;
  stampImageUrl?: string | null;
  signatoryName?: string | null;
  signatoryNameEn?: string | null;
};

export type OrganizationFilter = {
  name?: string;
  code?: string;
  /** Lily user id — limit directory to organizations linked to this user. */
  currentUserId?: number;
};

export type OrganizationPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: OrganizationFilter;
};

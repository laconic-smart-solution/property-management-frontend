/** Mirrors `OrganizationDto` in api-docs (`/api/v1/organizations/code/{code}`). */
export type CustomerOrganizationDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  name?: string;
  code?: string;
  companyTaxId?: string | null;
  registeredAddress?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
};

export type ApiResponseOrganizationDto = {
  success?: boolean;
  data?: CustomerOrganizationDto;
  message?: string;
};

/** `POST /api/v1/organizations/pageable` envelope (list). */
export type CustomerOrganizationPageMeta = {
  page?: number;
  size?: number;
  totalElements?: number;
  totalPages?: number;
};

export type ApiResponseOrganizationListDto = {
  success?: boolean;
  code?: number;
  message?: string;
  data?: CustomerOrganizationDto[];
  meta?: CustomerOrganizationPageMeta;
};

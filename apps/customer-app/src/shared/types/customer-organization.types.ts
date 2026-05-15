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

/** Mirrors `OrganizationDto` in api-docs (`/api/v1/organizations/code/{code}`). */
export type CustomerOrganizationDto = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
  name?: string;
  code?: string;
};

export type ApiResponseOrganizationDto = {
  success?: boolean;
  data?: CustomerOrganizationDto;
  message?: string;
};

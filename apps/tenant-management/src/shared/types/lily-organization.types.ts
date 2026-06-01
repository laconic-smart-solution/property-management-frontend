export type LilyOrganizationDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  name?: string;
  code?: string;
  companyTaxId?: string | null;
  registeredAddress?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
};

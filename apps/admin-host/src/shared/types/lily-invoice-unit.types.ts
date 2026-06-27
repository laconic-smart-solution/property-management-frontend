export const LILY_CODE_VALUE_CATEGORY_INVOICE_UNIT = "INVOICE_UNIT" as const;

export type LilyInvoiceUnitDto = {
  id?: number;
  createdAt?: string;
  updatedAt?: string;
  organizationId?: number | null;
  category?: string;
  type?: string;
  color?: string | null;
};

export type LilyInvoiceUnitFilter = {
  category?: string;
  type?: string;
};

export type LilyInvoiceUnitPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: LilyInvoiceUnitFilter;
};

export type LilyInvoiceUnitCreateRequest = {
  type: string;
};

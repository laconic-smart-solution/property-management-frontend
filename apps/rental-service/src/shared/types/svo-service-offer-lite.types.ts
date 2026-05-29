/** Row from `POST /svo/service-offers/pageable` (list projection). */

export type SvoServiceOfferListRow = {
  id: number;
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: string;
  paymentStructure: string;
  status: string;
  agreementFileName: string;
  description: string;
  unitOfMeasurement: string;
  updatedAt: string;
};

export type SvoServiceOffersPageFilter = {
  serviceName?: string;
  serviceCode?: string;
  status?: string;
};

export type SvoServiceOffersPageRequest = {
  pageNumber?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  filter?: SvoServiceOffersPageFilter;
};

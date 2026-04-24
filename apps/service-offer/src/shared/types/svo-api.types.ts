/**
 * Service offer DTOs. Aligned to a future API; list/create/update currently use
 * local persistence in the browser until the backend is available.
 */
export type SvoBillingCycle = "ONE_TIME" | "MONTHLY" | "ANNUAL";

export type SvoPaymentStructure = "FULL" | "SPLIT_70_30" | "SPLIT_50_50" | "CUSTOM";

export type SvoServiceStatus = "ACTIVE" | "INACTIVE";

export type SvoPersistedFile = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  /** Set when the file was small enough to persist; otherwise name/size only. */
  dataBase64?: string;
};

export type SvoServiceOffer = {
  id: string;
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: SvoBillingCycle;
  paymentStructure: SvoPaymentStructure;
  /** When payment is Custom Split, admin-defined wording (e.g. 40-30-30). */
  customSplitNotes: string;
  unitOfMeasurement: string;
  description: string;
  agreementTemplate: SvoPersistedFile | null;
  linkedDocuments: SvoPersistedFile[];
  minimumContractPeriod: string;
  internalNotes: string;
  status: SvoServiceStatus;
  createdAt: string;
  updatedAt: string;
};

export type SvoServiceOfferCreate = Omit<SvoServiceOffer, "id" | "createdAt" | "updatedAt">;
export type SvoServiceOfferUpdate = Partial<SvoServiceOfferCreate>;

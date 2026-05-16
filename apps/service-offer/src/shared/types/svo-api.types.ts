/**
 * Service offer DTOs — aligned to Lily `GET/POST/PUT /api/v1/svo/service-offers`.
 */
export type SvoBillingCycle =
  | "ONE_TIME"
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMI_ANNUALLY"
  | "ANNUAL"
  | "CUSTOM";

export type SvoServiceOfferPaymentTerm = {
  /** Lily row id when loaded from API */
  id?: number;
  deliverables: string;
  paymentPercent: number;
};

export type SvoPaymentStructure = "FULL" | "SPLIT_70_30" | "SPLIT_50_50" | "CUSTOM";

export type SvoServiceStatus = "ACTIVE" | "INACTIVE";

export type SvoPersistedFile = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  /** Legacy local-only payload (browser storage). */
  dataBase64?: string;
  /**
   * When set, the file is loaded from Lily (`GET .../agreement` or `.../linked/{id}/file`)
   * instead of {@link dataBase64}.
   */
  apiDownload?: { serviceOfferId: number; linkedId?: number };
  /** Direct URL from file-service (JSON create). Takes precedence over {@link apiDownload} for opening. */
  fileUrl?: string;
};

export type SvoServiceOffer = {
  id: string;
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: SvoBillingCycle;
  paymentStructure: SvoPaymentStructure;
  customSplitNotes: string;
  unitOfMeasurement: string;
  description: string;
  agreementTemplate: SvoPersistedFile | null;
  linkedDocuments: SvoPersistedFile[];
  minimumContractPeriod: string;
  internalNotes: string;
  status: SvoServiceStatus;
  /** Present when billing cycle is CUSTOM; persisted default milestones for the service. */
  defaultPaymentTerms: SvoServiceOfferPaymentTerm[];
  createdAt: string;
  updatedAt: string;
};

export type SvoServiceOfferCreate = Omit<SvoServiceOffer, "id" | "createdAt" | "updatedAt">;
export type SvoServiceOfferUpdate = Partial<SvoServiceOfferCreate>;

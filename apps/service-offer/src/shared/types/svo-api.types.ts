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

export type SvoChargeType =
  | "RENT"
  | "SERVICE_FEE"
  | "UTILITY"
  | "FACILITY"
  | "ONE_TIME_SERVICE"
  | "RECURRING_SERVICE"
  | "PENALTY"
  | "DEPOSIT";

export type SvoPricingType = "FIXED" | "PER_UNIT" | "PER_USAGE";

export type SvoChargePaymentTiming =
  | "UPFRONT"
  | "START_OF_MONTH"
  | "MID_MONTH"
  | "END_OF_MONTH"
  | "ON_INVOICE"
  | "ON_DELIVERY"
  | "CUSTOM";

export type SvoServiceCharge = {
  /** Lily row id when loaded from API */
  id?: number;
  chargeName: string;
  chargeType: SvoChargeType;
  amount: number;
  pricingType: SvoPricingType;
  paymentTiming: SvoChargePaymentTiming;
  paymentTimingNote: string;
  taxable: boolean;
  optional: boolean;
};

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
  /** Optional line items that describe what makes up the price (rent, utilities, fees, etc.). */
  charges: SvoServiceCharge[];
  createdAt: string;
  updatedAt: string;
};

export type SvoServiceOfferCreate = Omit<SvoServiceOffer, "id" | "createdAt" | "updatedAt">;
export type SvoServiceOfferUpdate = Partial<SvoServiceOfferCreate>;

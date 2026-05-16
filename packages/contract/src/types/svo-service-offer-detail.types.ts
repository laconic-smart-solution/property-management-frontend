/** Minimal service-offer detail for contract payment-term prefill. */
export type SvoBillingCycle =
  | "ONE_TIME"
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMI_ANNUALLY"
  | "ANNUAL"
  | "CUSTOM";

export type SvoPaymentStructure = "FULL" | "SPLIT_70_30" | "SPLIT_50_50" | "CUSTOM";

export type SvoServiceOfferPaymentTerm = {
  id?: number;
  deliverables: string;
  paymentPercent: number;
};

export type SvoServiceOfferDetailForContract = {
  id: number;
  serviceName: string;
  serviceCode: string;
  billingCycle: SvoBillingCycle;
  paymentStructure: SvoPaymentStructure;
  defaultPaymentTerms: SvoServiceOfferPaymentTerm[];
};

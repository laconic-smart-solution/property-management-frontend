import type { ServiceContractBillingCycle } from "../types";
import type {
  SvoBillingCycle,
  SvoPaymentStructure,
  SvoServiceOfferDetailForContract,
  SvoServiceOfferPaymentTerm,
} from "../types/svo-service-offer-detail.types";

export type ContractPaymentTermRow = {
  serviceOfferId?: number;
  deliverables: string;
  paymentPercent: number;
};

export function mapSvoBillingCycleToContract(
  cycle: SvoBillingCycle,
): ServiceContractBillingCycle {
  switch (cycle) {
    case "MONTHLY":
      return "MONTHLY";
    case "QUARTERLY":
      return "QUARTERLY";
    case "SEMI_ANNUALLY":
      return "SEMI_ANNUALLY";
    case "ANNUAL":
      return "ANNUALLY";
    case "ONE_TIME":
    case "CUSTOM":
      return "CUSTOM";
    default:
      return "MONTHLY";
  }
}

function deriveTermsFromPaymentStructure(
  structure: SvoPaymentStructure,
  serviceName: string,
): SvoServiceOfferPaymentTerm[] {
  const prefix = serviceName.trim() || "Service";
  switch (structure) {
    case "SPLIT_70_30":
      return [
        { deliverables: `${prefix} — 70% on delivery`, paymentPercent: 70 },
        { deliverables: `${prefix} — 30% on completion`, paymentPercent: 30 },
      ];
    case "SPLIT_50_50":
      return [
        { deliverables: `${prefix} — 50% upfront`, paymentPercent: 50 },
        { deliverables: `${prefix} — 50% on completion`, paymentPercent: 50 },
      ];
    case "FULL":
    default:
      return [{ deliverables: `${prefix} — full payment`, paymentPercent: 100 }];
  }
}

export function buildContractPaymentTermsFromOffer(
  offer: SvoServiceOfferDetailForContract,
): ContractPaymentTermRow[] {
  const mapped = mapSvoBillingCycleToContract(offer.billingCycle);
  if (mapped !== "CUSTOM") {
    return [];
  }

  const name = offer.serviceName?.trim() || `Service #${offer.id}`;
  let terms: SvoServiceOfferPaymentTerm[] = [];

  if (offer.billingCycle === "ONE_TIME") {
    terms = [{ deliverables: `${name} — one-time payment`, paymentPercent: 100 }];
  } else if ((offer.defaultPaymentTerms?.length ?? 0) > 0) {
    terms = offer.defaultPaymentTerms;
  } else {
    terms = deriveTermsFromPaymentStructure(offer.paymentStructure, name);
  }

  return terms.map((t) => ({
    serviceOfferId: offer.id,
    deliverables: t.deliverables.trim(),
    paymentPercent: Number(t.paymentPercent),
  }));
}

export function mergePaymentTermsForServices(
  offers: SvoServiceOfferDetailForContract[],
): ContractPaymentTermRow[] {
  return offers.flatMap((o) => buildContractPaymentTermsFromOffer(o));
}

export function primaryContractBillingCycleFromOffers(
  offers: SvoServiceOfferDetailForContract[],
): ServiceContractBillingCycle {
  if (offers.length === 0) {
    return "MONTHLY";
  }
  return mapSvoBillingCycleToContract(offers[0]!.billingCycle);
}

export function billingCycleMismatchNote(
  offers: SvoServiceOfferDetailForContract[],
): string | null {
  if (offers.length < 2) {
    return null;
  }
  const primary = mapSvoBillingCycleToContract(offers[0]!.billingCycle);
  const differs = offers.slice(1).some((o) => mapSvoBillingCycleToContract(o.billingCycle) !== primary);
  if (!differs) {
    return null;
  }
  return "Selected services use different billing cycles. Contract billing uses the first service; adjust if needed.";
}

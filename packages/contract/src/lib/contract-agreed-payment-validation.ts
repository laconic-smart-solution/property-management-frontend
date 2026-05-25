import type { UseFormReturn } from "react-hook-form";
import type { ServiceContractBaseFormValues } from "../schema/service-contract-base.schema";
import type { SvoServiceOfferDetailForContract } from "../types/svo-service-offer-detail.types";

/**
 * Computes catalog standard-price totals for the selected service offers.
 * `ready` is false while any selected id is still missing from `offers` (e.g. loading).
 */
export function getCatalogPricingState(
  serviceIds: number[],
  offers: SvoServiceOfferDetailForContract[],
): { ready: boolean; totalStandardThb: number } {
  const ids = serviceIds.filter((id) => id > 0);
  if (ids.length === 0) {
    return { ready: false, totalStandardThb: 0 };
  }
  const byId = new Map(offers.map((o) => [o.id, o]));
  let total = 0;
  for (const id of ids) {
    const o = byId.get(id);
    if (!o) {
      return { ready: false, totalStandardThb: 0 };
    }
    total += Number(o.standardPriceThb ?? 0);
  }
  return { ready: true, totalStandardThb: total };
}

export function agreedPaymentRequiredForCatalog(ready: boolean, totalStandardThb: number): boolean {
  return ready && totalStandardThb <= 0;
}

export function parseAgreedPaymentAmountThb(raw: unknown): number | undefined {
  if (raw == null || raw === "") {
    return undefined;
  }
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * When every selected catalog offer has standard price 0, billing needs an agreed contract amount.
 */
export function validateAgreedPaymentForZeroCatalog(
  form: Pick<UseFormReturn<ServiceContractBaseFormValues>, "getValues" | "setError" | "clearErrors">,
  serviceIds: number[],
  offers: SvoServiceOfferDetailForContract[],
): boolean {
  const { ready, totalStandardThb } = getCatalogPricingState(serviceIds, offers);
  if (!agreedPaymentRequiredForCatalog(ready, totalStandardThb)) {
    form.clearErrors("agreedPaymentAmountThb");
    return true;
  }
  const agreed = parseAgreedPaymentAmountThb(form.getValues("agreedPaymentAmountThb"));
  if (agreed == null || agreed <= 0) {
    form.setError("agreedPaymentAmountThb", {
      type: "manual",
      message:
        "Selected services have no catalog price. Enter an agreed payment amount (THB) for billing.",
    });
    return false;
  }
  form.clearErrors("agreedPaymentAmountThb");
  return true;
}

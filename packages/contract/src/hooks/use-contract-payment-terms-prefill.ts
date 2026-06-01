import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import type { UseFormReturn } from "react-hook-form";
import {
  billingCycleMismatchNote,
  mergePaymentTermsForServices,
  primaryContractBillingCycleFromOffers,
} from "../lib/contract-payment-terms-prefill";
import type { ServiceContractBaseFormValues } from "../schema/service-contract-base.schema";
import { useSvoServiceOffersDetails } from "./use-svo-service-offer-details";
import type { ContractApis } from "../api/create-contract-apis";

type Options = {
  form: UseFormReturn<ServiceContractBaseFormValues>;
  serviceIds: number[];
  paymentTermsTouchedRef: MutableRefObject<boolean>;
  enabled?: boolean;
  apis?: ContractApis;
  onMismatchNote?: (note: string | null) => void;
};

function stableServiceIdsKey(serviceIds: number[]): string {
  return [...new Set(serviceIds.filter((id) => id > 0))].sort((a, b) => a - b).join(",");
}

/**
 * When services change and the user has not edited milestones, auto-fill billing cycle and payment terms.
 */
export function useContractPaymentTermsPrefill({
  form,
  serviceIds,
  paymentTermsTouchedRef,
  enabled = true,
  apis,
  onMismatchNote,
}: Options) {
  const serviceIdsKey = useMemo(
    () => stableServiceIdsKey(serviceIds),
    // Compare by value — useWatch returns a new array reference on every form update.
    [stableServiceIdsKey(serviceIds)],
  );

  const { offers, isFetching } = useSvoServiceOffersDetails(serviceIds, apis);
  const lastAppliedOfferKeyRef = useRef<string>("");
  const prevServiceIdsKeyRef = useRef<string | null>(null);

  const offerCatalogKey = useMemo(() => {
    if (!serviceIdsKey) {
      return "";
    }
    const idSet = new Set(serviceIdsKey.split(",").map((s) => Number(s)));
    return offers
      .filter((o) => idSet.has(o.id))
      .sort((a, b) => a.id - b.id)
      .map((o) => `${o.id}:${o.billingCycle}`)
      .join("|");
  }, [serviceIdsKey, offers]);

  const { setValue } = form;

  useEffect(() => {
    if (!enabled || !serviceIdsKey) {
      onMismatchNote?.(null);
      prevServiceIdsKeyRef.current = serviceIdsKey || null;
      return;
    }
    if (isFetching || !offerCatalogKey) {
      return;
    }

    const servicesSelectionChanged =
      prevServiceIdsKeyRef.current != null &&
      prevServiceIdsKeyRef.current !== serviceIdsKey;

    if (offerCatalogKey === lastAppliedOfferKeyRef.current) {
      prevServiceIdsKeyRef.current = serviceIdsKey;
      return;
    }

    if (servicesSelectionChanged && paymentTermsTouchedRef.current) {
      const ok = window.confirm(
        "Changing services will replace payment milestones with defaults from the selected services. Continue?",
      );
      if (!ok) {
        prevServiceIdsKeyRef.current = serviceIdsKey;
        lastAppliedOfferKeyRef.current = offerCatalogKey;
        return;
      }
      paymentTermsTouchedRef.current = false;
    }

    if (paymentTermsTouchedRef.current && !servicesSelectionChanged) {
      prevServiceIdsKeyRef.current = serviceIdsKey;
      return;
    }

    const ids = serviceIdsKey.split(",").map((s) => Number(s));
    const ordered = ids
      .map((id) => offers.find((o) => o.id === id))
      .filter((o): o is NonNullable<typeof o> => o != null);
    if (ordered.length === 0) {
      return;
    }

    lastAppliedOfferKeyRef.current = offerCatalogKey;
    prevServiceIdsKeyRef.current = serviceIdsKey;

    const billingCycle = primaryContractBillingCycleFromOffers(ordered);
    setValue("billingCycle", billingCycle, { shouldValidate: true });
    if (billingCycle === "CUSTOM") {
      setValue("paymentTerms", mergePaymentTermsForServices(ordered), {
        shouldValidate: true,
      });
    } else {
      setValue("paymentTerms", [], { shouldValidate: false });
    }
    onMismatchNote?.(billingCycleMismatchNote(ordered));
  }, [
    enabled,
    serviceIdsKey,
    offerCatalogKey,
    isFetching,
    offers,
    setValue,
    onMismatchNote,
    paymentTermsTouchedRef,
  ]);
}

import type { SvoCreateByUrlBody } from "@service-offer/shared/api/svo-lily-api";
import type { SvoBillingCycle, SvoPaymentStructure, SvoServiceStatus } from "@service-offer/shared/types/svo-api.types";

/** JSON `data` part for create/update (Lily DTOs). */
export type SvoFormScalarPayload = {
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: SvoBillingCycle;
  paymentStructure: SvoPaymentStructure;
  customSplitNotes: string;
  unitOfMeasurement: string;
  description: string;
  minimumContractPeriod: string;
  internalNotes: string;
  status: SvoServiceStatus;
};

type LilyCreateData = {
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: SvoBillingCycle;
  paymentStructure: SvoPaymentStructure;
  customSplitNotes: string | null;
  unitOfMeasurement: string;
  description: string;
  minimumContractPeriod: string | null;
  internalNotes: string | null;
  status: SvoServiceStatus;
};

type LilyUpdateData = {
  serviceName: string;
  serviceCode: string;
  standardPriceThb: number;
  billingCycle: SvoBillingCycle;
  paymentStructure: SvoPaymentStructure;
  customSplitNotes: string | null;
  unitOfMeasurement: string;
  description: string;
  minimumContractPeriod: string | null;
  internalNotes: string | null;
  status: SvoServiceStatus;
  removeLinkedDocumentIds: number[];
};

function nullIfEmpty(s: string): string | null {
  const t = s.trim();
  return t.length > 0 ? t : null;
}

export function toSvoCreateByUrlBody(
  v: SvoFormScalarPayload,
  agreementFileUrl: string,
  linkedFileUrls: string[],
): SvoCreateByUrlBody {
  const c = toCreateJson(v);
  return {
    ...c,
    agreementFileUrl: agreementFileUrl.trim(),
    linkedFileUrls: [...linkedFileUrls],
  };
}

function toCreateJson(v: SvoFormScalarPayload): LilyCreateData {
  return {
    serviceName: v.serviceName.trim(),
    serviceCode: v.serviceCode.trim(),
    standardPriceThb: v.standardPriceThb,
    billingCycle: v.billingCycle,
    paymentStructure: v.paymentStructure,
    customSplitNotes: nullIfEmpty(v.customSplitNotes),
    unitOfMeasurement: v.unitOfMeasurement.trim(),
    description: v.description.trim(),
    minimumContractPeriod: nullIfEmpty(v.minimumContractPeriod),
    internalNotes: nullIfEmpty(v.internalNotes),
    status: v.status,
  };
}

function toUpdateJson(v: SvoFormScalarPayload, removeLinkedDocumentIds: number[]): LilyUpdateData {
  return {
    ...toCreateJson(v),
    removeLinkedDocumentIds,
  };
}

export function buildSvoUpdateFormData(
  values: SvoFormScalarPayload,
  agreementFile: File | null,
  keepLinkedIds: string[],
  newLinkedFiles: File[],
  existingLinked: { id: string }[],
): FormData {
  const removed = existingLinked
    .map((d) => d.id)
    .filter((id) => !keepLinkedIds.includes(id))
    .map((id) => Number(id))
    .filter((n) => Number.isFinite(n) && n > 0);

  const data = toUpdateJson(values, removed);
  const form = new FormData();
  form.append("data", new Blob([JSON.stringify(data)], { type: "application/json" }));
  if (agreementFile) {
    form.append("agreement", agreementFile);
  }
  for (const f of newLinkedFiles) {
    form.append("linked", f);
  }
  return form;
}

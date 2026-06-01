import type { SvoCreateByUrlBody } from "@service-offer/shared/api/svo-lily-api";
import type {
  SvoBillingCycle,
  SvoChargePaymentTiming,
  SvoChargeType,
  SvoPaymentStructure,
  SvoPricingType,
  SvoServiceStatus,
} from "@service-offer/shared/types/svo-api.types";

export type SvoChargePayloadRow = {
  chargeName: string;
  chargeType: SvoChargeType;
  amount: number;
  pricingType: SvoPricingType;
  paymentTiming: SvoChargePaymentTiming;
  paymentTimingNote: string | null;
  taxable: boolean;
  optional: boolean;
};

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
  defaultPaymentTerms: Array<{ deliverables: string; paymentPercent: number }>;
  charges: SvoChargePayloadRow[];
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
  defaultPaymentTerms: Array<{ deliverables: string; paymentPercent: number }>;
  charges: SvoChargePayloadRow[];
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
  defaultPaymentTerms: Array<{ deliverables: string; paymentPercent: number }> | null;
  charges: SvoChargePayloadRow[];
};

function nullIfEmpty(s: string): string | null {
  const t = s.trim();
  return t.length > 0 ? t : null;
}

function mapCharges(rows: SvoChargePayloadRow[]): SvoChargePayloadRow[] {
  return rows.map((r) => ({
    chargeName: r.chargeName.trim(),
    chargeType: r.chargeType,
    amount: r.amount,
    pricingType: r.pricingType,
    paymentTiming: r.paymentTiming,
    paymentTimingNote:
      r.paymentTimingNote == null ? null : nullIfEmpty(r.paymentTimingNote),
    taxable: r.taxable,
    optional: r.optional,
  }));
}

export function toSvoCreateByUrlBody(
  v: SvoFormScalarPayload,
  agreementFileUrl: string | null,
  linkedFileUrls: string[],
): SvoCreateByUrlBody {
  const c = toCreateJson(v);
  const url = agreementFileUrl?.trim();
  return {
    ...c,
    agreementFileUrl: url && url.length > 0 ? url : null,
    linkedFileUrls: [...linkedFileUrls],
  };
}

function toCreateJson(v: SvoFormScalarPayload): LilyCreateData {
  const terms =
    v.billingCycle === "CUSTOM"
      ? v.defaultPaymentTerms.map((r) => ({
          deliverables: r.deliverables,
          paymentPercent: r.paymentPercent,
        }))
      : [];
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
    defaultPaymentTerms: terms,
    charges: mapCharges(v.charges),
  };
}

function toUpdateJson(v: SvoFormScalarPayload, removeLinkedDocumentIds: number[]): LilyUpdateData {
  return {
    ...toCreateJson(v),
    removeLinkedDocumentIds,
    defaultPaymentTerms:
      v.billingCycle === "CUSTOM"
        ? v.defaultPaymentTerms.map((r) => ({
            deliverables: r.deliverables,
            paymentPercent: r.paymentPercent,
          }))
        : null,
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

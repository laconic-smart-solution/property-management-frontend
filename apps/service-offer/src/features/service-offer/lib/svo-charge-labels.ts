import type {
  SvoChargePaymentTiming,
  SvoChargeType,
  SvoPricingType,
} from "@service-offer/shared/types/svo-api.types";

export const SVO_CHARGE_TYPE_LABEL: Record<SvoChargeType, string> = {
  RENT: "Rent",
  SERVICE_FEE: "Service fee",
  UTILITY: "Utility",
  FACILITY: "Facility",
  ONE_TIME_SERVICE: "One-time service",
  RECURRING_SERVICE: "Recurring service",
  PENALTY: "Penalty",
  DEPOSIT: "Deposit",
};

export const SVO_CHARGE_TYPE_OPTIONS = (Object.keys(SVO_CHARGE_TYPE_LABEL) as SvoChargeType[]).map(
  (value) => ({ value, label: SVO_CHARGE_TYPE_LABEL[value] }),
);

export const SVO_PRICING_TYPE_LABEL: Record<SvoPricingType, string> = {
  FIXED: "Fixed",
  PER_UNIT: "Per unit",
  PER_USAGE: "Per usage",
};

export const SVO_PRICING_TYPE_OPTIONS = (Object.keys(SVO_PRICING_TYPE_LABEL) as SvoPricingType[]).map(
  (value) => ({ value, label: SVO_PRICING_TYPE_LABEL[value] }),
);

/** Full label for detail views and tooltips. */
export const SVO_PAYMENT_TIMING_LABEL: Record<SvoChargePaymentTiming, string> = {
  UPFRONT: "Upfront (at signing / start)",
  START_OF_MONTH: "Start of month",
  MID_MONTH: "Mid-month",
  END_OF_MONTH: "End of month",
  ON_INVOICE: "When invoiced",
  ON_DELIVERY: "On delivery / milestone",
  CUSTOM: "Custom timing",
};

/** Compact label for form selects. */
export const SVO_PAYMENT_TIMING_SELECT_LABEL: Record<SvoChargePaymentTiming, string> = {
  UPFRONT: "Upfront",
  START_OF_MONTH: "Start of month",
  MID_MONTH: "Mid-month",
  END_OF_MONTH: "End of month",
  ON_INVOICE: "On invoice",
  ON_DELIVERY: "On delivery",
  CUSTOM: "Custom",
};

export const SVO_PAYMENT_TIMING_OPTIONS = (
  Object.keys(SVO_PAYMENT_TIMING_SELECT_LABEL) as SvoChargePaymentTiming[]
).map((value) => ({ value, label: SVO_PAYMENT_TIMING_SELECT_LABEL[value] }));

const CHARGE_TYPE_SET: ReadonlySet<string> = new Set(Object.keys(SVO_CHARGE_TYPE_LABEL));
const PRICING_TYPE_SET: ReadonlySet<string> = new Set(Object.keys(SVO_PRICING_TYPE_LABEL));
const PAYMENT_TIMING_SET: ReadonlySet<string> = new Set(Object.keys(SVO_PAYMENT_TIMING_LABEL));

export function parseImportedChargeType(raw: string | null | undefined): SvoChargeType | null {
  if (raw == null) return null;
  const u = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return CHARGE_TYPE_SET.has(u) ? (u as SvoChargeType) : null;
}

export function parseImportedPricingType(raw: string | null | undefined): SvoPricingType | null {
  if (raw == null) return null;
  const u = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return PRICING_TYPE_SET.has(u) ? (u as SvoPricingType) : null;
}

export function parseImportedPaymentTiming(
  raw: string | null | undefined,
): SvoChargePaymentTiming | null {
  if (raw == null) return null;
  const u = raw.trim().toUpperCase().replace(/[\s-]+/g, "_");
  return PAYMENT_TIMING_SET.has(u) ? (u as SvoChargePaymentTiming) : null;
}

export function formatChargePaymentTiming(
  timing: SvoChargePaymentTiming,
  note?: string | null,
): string {
  const base = SVO_PAYMENT_TIMING_LABEL[timing] ?? timing;
  const n = note?.trim();
  if (timing === "CUSTOM" && n) return n;
  if (n && timing !== "CUSTOM") return `${base} (${n})`;
  return base;
}

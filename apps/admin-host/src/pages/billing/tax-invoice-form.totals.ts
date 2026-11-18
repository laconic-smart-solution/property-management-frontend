import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

type DiscountInputs = Pick<
  TaxInvoiceFormValues,
  "discount" | "discountKind" | "discountPercentage" | "discountEnabled"
>;

export function computeItemsSubtotal(
  items: TaxInvoiceFormValues["items"],
): number {
  return roundMoney(
    items.reduce((sum, row) => {
      const q = Number(row.quantity) || 0;
      const p = Number(row.unitPrice) || 0;
      return sum + roundMoney(q * p);
    }, 0),
  );
}

/** Lump-sum discount in THB applied before VAT (capped at subtotal). */
export function computeTaxInvoiceDiscountAppliedThb(
  subtotal: number,
  inputs: DiscountInputs,
): number {
  if (inputs.discountEnabled === "no") {
    return 0;
  }
  const sub = roundMoney(Math.max(0, subtotal));
  if (inputs.discountKind === "percent") {
    const pct = Math.min(
      100,
      Math.max(0, Number(inputs.discountPercentage) || 0),
    );
    return roundMoney(sub * (pct / 100));
  }
  const fixed = Math.max(0, Number(inputs.discount) || 0);
  return roundMoney(Math.min(fixed, sub));
}

/**
 * `amount` per line = quantity × unitPrice; then subtotal, discount, VAT, grand total.
 */
export function computeTaxInvoiceTotals(
  values: Pick<
    TaxInvoiceFormValues,
    | "items"
    | "discount"
    | "discountKind"
    | "discountPercentage"
    | "discountEnabled"
    | "vatEnabled"
    | "vatPercent"
  >,
): Pick<TaxInvoiceFormValues, "subtotal" | "beforeVat" | "vatAmount" | "grandTotal"> & {
  discountAppliedThb: number;
} {
  const subtotal = computeItemsSubtotal(values.items);
  const discountAppliedThb = computeTaxInvoiceDiscountAppliedThb(subtotal, {
    discount: values.discount,
    discountKind: values.discountKind,
    discountPercentage: values.discountPercentage,
    discountEnabled: values.discountEnabled,
  });
  const beforeVat = roundMoney(Math.max(0, subtotal - discountAppliedThb));
  const applyVat = values.vatEnabled === "yes";
  const vatAmount = applyVat
    ? roundMoney(beforeVat * (values.vatPercent / 100))
    : 0;
  const grandTotal = roundMoney(beforeVat + vatAmount);
  return {
    subtotal,
    discountAppliedThb,
    beforeVat,
    vatAmount,
    grandTotal,
  };
}

export function lineAmount(quantity: number, unitPrice: number): number {
  return roundMoney(quantity * unitPrice);
}

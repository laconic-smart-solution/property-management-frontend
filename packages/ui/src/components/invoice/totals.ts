import type { DiscountKind, TaxInvoiceLineItem, TaxInvoiceTotalsData } from "./types";

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

export function lineAmount(quantity: number, unitPrice: number): number {
  return roundMoney((Number(quantity) || 0) * (Number(unitPrice) || 0));
}

export function computeItemsSubtotal(items: TaxInvoiceLineItem[]): number {
  return roundMoney(
    items.reduce((sum, row) => {
      const q = Number(row.quantity) || 0;
      const p = Number(row.unitPrice) || 0;
      return sum + roundMoney(q * p);
    }, 0),
  );
}

export function computeTaxInvoiceDiscountAppliedThb(
  subtotal: number,
  discountKind: DiscountKind,
  discount: number,
  discountPercentage: number,
  discountEnabled: "yes" | "no" = "yes",
): number {
  if (discountEnabled === "no") {
    return 0;
  }
  const sub = roundMoney(Math.max(0, subtotal));
  if (discountKind === "percent") {
    const pct = Math.min(100, Math.max(0, Number(discountPercentage) || 0));
    return roundMoney(sub * (pct / 100));
  }
  const fixed = Math.max(0, Number(discount) || 0);
  return roundMoney(Math.min(fixed, sub));
}

export function computeTaxInvoiceTotals(params: {
  items: TaxInvoiceLineItem[];
  discountKind: DiscountKind;
  discount: number;
  discountPercentage: number;
  discountEnabled?: "yes" | "no";
  vatEnabled: "yes" | "no";
  vatPercent: number;
}): TaxInvoiceTotalsData {
  const discountEnabled = params.discountEnabled === "no" ? "no" : "yes";
  const subtotal = computeItemsSubtotal(params.items);
  const discountAppliedThb = computeTaxInvoiceDiscountAppliedThb(
    subtotal,
    params.discountKind,
    params.discount,
    params.discountPercentage,
    discountEnabled,
  );
  const beforeVat = roundMoney(Math.max(0, subtotal - discountAppliedThb));
  const applyVat = params.vatEnabled === "yes";
  const vatAmount = applyVat
    ? roundMoney(beforeVat * (params.vatPercent / 100))
    : 0;
  const grandTotal = roundMoney(beforeVat + vatAmount);

  return {
    discountKind: params.discountKind,
    discount: params.discount,
    discountPercentage: params.discountPercentage,
    discountEnabled,
    vatEnabled: params.vatEnabled,
    vatPercent: params.vatPercent,
    subtotal,
    discountAppliedThb,
    beforeVat,
    vatAmount,
    grandTotal,
  };
}

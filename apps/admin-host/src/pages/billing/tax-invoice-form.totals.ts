import type { TaxInvoiceFormValues } from "./tax-invoice-form.schema";

export function roundMoney(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * `amount` per line = quantity × unitPrice; then subtotal, discount, VAT, grand total.
 */
export function computeTaxInvoiceTotals(
  values: Pick<TaxInvoiceFormValues, "items" | "discount" | "vatPercent">,
): Pick<TaxInvoiceFormValues, "subtotal" | "beforeVat" | "vatAmount" | "grandTotal"> {
  const subtotal = roundMoney(
    values.items.reduce((sum, row) => {
      const line = roundMoney(row.quantity * row.unitPrice);
      return sum + line;
    }, 0),
  );
  const discount = roundMoney(Math.max(0, values.discount));
  const beforeVat = roundMoney(Math.max(0, subtotal - discount));
  const vatAmount = roundMoney(beforeVat * (values.vatPercent / 100));
  const grandTotal = roundMoney(beforeVat + vatAmount);
  return { subtotal, beforeVat, vatAmount, grandTotal };
}

export function lineAmount(quantity: number, unitPrice: number): number {
  return roundMoney(quantity * unitPrice);
}

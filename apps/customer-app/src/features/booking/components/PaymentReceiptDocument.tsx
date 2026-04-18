import { forwardRef } from "react";
import type { CustomerBooking } from "@repo/booking-reservation";
import type { CustomerPaymentReceipt } from "@customer-app/shared/types/customer-invoice.types";

export type PaymentReceiptDocumentProps = {
  invoice: CustomerPaymentReceipt;
  booking: CustomerBooking | null;
};

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function formatPaidAt(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export const PaymentReceiptDocument = forwardRef<
  HTMLDivElement,
  PaymentReceiptDocumentProps
>(function PaymentReceiptDocument({ invoice, booking }, ref) {
  return (
    <div
      ref={ref}
      className="rounded-xl border border-neutral-200 bg-white p-8 text-neutral-900 shadow-sm"
      style={{ maxWidth: "720px" }}
    >
      <div className="border-b border-neutral-200 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Payment receipt
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
          Thank you
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Property Management · Booking payment
        </p>
      </div>

      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex justify-between gap-4 border-b border-dashed border-neutral-200 py-2">
          <dt className="text-neutral-500">Invoice no.</dt>
          <dd className="text-right font-mono font-medium text-neutral-900">
            {invoice.invoiceNumber || "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-dashed border-neutral-200 py-2">
          <dt className="text-neutral-500">Booking reference</dt>
          <dd className="text-right font-mono font-medium text-neutral-900">
            {invoice.bookingReference || booking?.booking_reference || "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-dashed border-neutral-200 py-2">
          <dt className="text-neutral-500">Booking date</dt>
          <dd className="text-right font-medium text-neutral-900">
            {invoice.bookingDate || booking?.booking_date || "—"}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-dashed border-neutral-200 py-2">
          <dt className="text-neutral-500">Unit</dt>
          <dd className="text-right font-medium text-neutral-900">
            {invoice.unitRef?.trim() ||
              (booking?.unit_id ? `Unit ${booking.unit_id}` : "—")}
          </dd>
        </div>
        <div className="flex justify-between gap-4 border-b border-dashed border-neutral-200 py-2">
          <dt className="text-neutral-500">Paid on</dt>
          <dd className="text-right font-medium text-neutral-900">
            {formatPaidAt(invoice.paidAt)}
          </dd>
        </div>
        {invoice.paymentProvider?.trim() ? (
          <div className="flex justify-between gap-4 border-b border-dashed border-neutral-200 py-2">
            <dt className="text-neutral-500">Payment method</dt>
            <dd className="text-right font-medium text-neutral-900">
              {invoice.paymentProvider}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-8 rounded-lg bg-neutral-50 px-4 py-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
          Amount paid
        </p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-neutral-900">
          ฿{formatBaht(invoice.amount ?? 0)}
          <span className="ml-2 text-base font-semibold text-neutral-600">
            {invoice.currencyCode || "THB"}
          </span>
        </p>
      </div>

      <p className="mt-8 text-center text-xs text-neutral-500">
        This receipt was generated for your records. For questions, contact
        property management.
      </p>
    </div>
  );
});

import type { CustomerBooking } from "@repo/booking-reservation";
import type {
  CustomerPaymentReceipt,
  CustomerReceiptParty,
} from "@customer-app/shared/types/customer-invoice.types";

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

function formatDisplayDate(raw: string | null | undefined): string {
  if (!raw?.trim()) return "—";
  const t = Date.parse(raw);
  if (!Number.isNaN(t)) {
    return new Date(t).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }
  return raw;
}

function MonoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed border-border py-2">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-mono text-sm font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}

function TextRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-dashed border-border py-2">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="max-w-[65%] text-right text-sm font-medium text-foreground">
        {value}
      </dd>
    </div>
  );
}

function PartyBlock({
  title,
  party,
}: {
  title: string;
  party: CustomerReceiptParty;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </p>
      {party.name ? (
        <p className="mt-2 font-semibold text-foreground">{party.name}</p>
      ) : null}
      {party.taxId ? (
        <p className="mt-1 text-muted-foreground">Tax ID · {party.taxId}</p>
      ) : null}
      {party.address ? (
        <p className="mt-2 whitespace-pre-line text-muted-foreground">
          {party.address}
        </p>
      ) : null}
      <div className="mt-2 space-y-0.5 text-muted-foreground">
        {party.phone ? <p>Tel · {party.phone}</p> : null}
        {party.email ? <p>{party.email}</p> : null}
      </div>
    </div>
  );
}

export function PaymentReceiptDocument({
  invoice,
  booking,
}: PaymentReceiptDocumentProps) {
  const hasLineItems = (invoice.lineItems?.length ?? 0) > 0;
  const showDiscount =
    invoice.discount != null &&
    Number.isFinite(invoice.discount) &&
    invoice.discount !== 0;
  const showBeforeVat =
    invoice.beforeVat != null && Number.isFinite(invoice.beforeVat);
  const showVatAmount =
    invoice.vatAmount != null && Number.isFinite(invoice.vatAmount);
  const showSubtotal =
    invoice.subtotal != null && Number.isFinite(invoice.subtotal);
  const showMaintSplit =
    invoice.maintenanceTotalThb != null &&
    invoice.adminPayThb != null &&
    Number.isFinite(invoice.maintenanceTotalThb) &&
    Number.isFinite(invoice.adminPayThb);
  const vatPctLabel =
    invoice.vatPercent != null && Number.isFinite(invoice.vatPercent)
      ? `${invoice.vatPercent}%`
      : null;

  return (
    <div className="rounded-xl border border-border bg-card p-6 text-foreground shadow-sm sm:p-8">
      <div className="border-b border-border pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
          Payment receipt
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground">
          Thank you
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {invoice.documentTitle?.trim() ||
            "Property management · Booking payment"}
        </p>
      </div>

      {invoice.seller || invoice.billTo ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {invoice.seller ? (
            <PartyBlock title="From (seller)" party={invoice.seller} />
          ) : null}
          {invoice.billTo ? (
            <PartyBlock title="Bill to" party={invoice.billTo} />
          ) : null}
        </div>
      ) : null}

      <dl className="mt-6 space-y-0 text-sm">
        <MonoRow label="Invoice no." value={invoice.invoiceNumber || "—"} />
        <MonoRow
          label="Booking reference"
          value={invoice.bookingReference || booking?.booking_reference || "—"}
        />
        <TextRow
          label="Invoice date"
          value={formatDisplayDate(invoice.bookingDate)}
        />
        <TextRow
          label="Booking date"
          value={
            booking?.booking_date?.trim()
              ? formatDisplayDate(booking.booking_date)
              : "—"
          }
        />
        <TextRow
          label="Unit"
          value={
            invoice.unitRef?.trim() ||
            (booking?.unit_id ? `Unit ${booking.unit_id}` : "—")
          }
        />
        {invoice.entityType || invoice.entityId != null ? (
          <TextRow
            label="Reference"
            value={
              invoice.entityType && invoice.entityId != null
                ? `${invoice.entityType} #${invoice.entityId}`
                : invoice.entityId != null
                  ? `#${invoice.entityId}`
                  : (invoice.entityType ?? "—")
            }
          />
        ) : null}
        <TextRow label="Paid on" value={formatPaidAt(invoice.paidAt)} />
        {invoice.paymentProvider?.trim() ? (
          <TextRow label="Payment method" value={invoice.paymentProvider} />
        ) : null}
        {invoice.payniTransactionId?.trim() ? (
          <MonoRow
            label="Transaction ref."
            value={invoice.payniTransactionId}
          />
        ) : null}
      </dl>

      {hasLineItems ? (
        <div className="mt-8 overflow-x-auto rounded-lg border border-border">
          <table className="w-full min-w-[320px] text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-semibold">#</th>
                <th className="px-3 py-2 font-semibold">Description</th>
                <th className="px-3 py-2 text-right font-semibold">Qty</th>
                <th className="px-3 py-2 text-right font-semibold">Price</th>
                <th className="px-3 py-2 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems!.map((row, i) => (
                <tr
                  key={`${row.lineNo ?? i}-${row.description}`}
                  className="border-b border-border/60 last:border-b-0"
                >
                  <td className="px-3 py-2.5 tabular-nums text-muted-foreground">
                    {row.lineNo ?? i + 1}
                  </td>
                  <td className="px-3 py-2.5 text-foreground">
                    <span className="font-medium">{row.description}</span>
                    {row.descriptionDetail ? (
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {row.descriptionDetail}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                    {row.quantity != null ? row.quantity : "—"}
                    {row.unit ? (
                      <span className="text-muted-foreground/80"> {row.unit}</span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                    {row.unitPrice != null
                      ? `฿${formatBaht(row.unitPrice)}`
                      : "—"}
                  </td>
                  <td className="px-3 py-2.5 text-right font-medium tabular-nums text-foreground">
                    {row.amount != null ? `฿${formatBaht(row.amount)}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="mt-8 space-y-0 rounded-lg border border-border bg-muted/25 px-4 py-4 text-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Amount summary
        </p>
        {showSubtotal ? (
          <div className="mt-3 flex justify-between gap-4">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="tabular-nums font-medium text-foreground">
              ฿{formatBaht(invoice.subtotal!)}
            </span>
          </div>
        ) : null}
        {showDiscount ? (
          <div className="mt-2 flex justify-between gap-4">
            <span className="text-muted-foreground">Discount</span>
            <span className="tabular-nums font-medium text-foreground">
              −฿{formatBaht(Math.abs(invoice.discount!))}
            </span>
          </div>
        ) : null}
        {showBeforeVat ? (
          <div className="mt-2 flex justify-between gap-4">
            <span className="text-muted-foreground">Before VAT</span>
            <span className="tabular-nums font-medium text-foreground">
              ฿{formatBaht(invoice.beforeVat!)}
            </span>
          </div>
        ) : null}
        {showVatAmount ? (
          <div className="mt-2 flex justify-between gap-4">
            <span className="text-muted-foreground">
              VAT{vatPctLabel ? ` (${vatPctLabel})` : ""}
            </span>
            <span className="tabular-nums font-medium text-foreground">
              ฿{formatBaht(invoice.vatAmount!)}
            </span>
          </div>
        ) : null}
        {showMaintSplit ? (
          <>
            <div className="mt-3 flex justify-between gap-4 border-t border-dashed border-border pt-3">
              <span className="text-muted-foreground">Total maintenance work</span>
              <span className="tabular-nums font-medium text-foreground">
                ฿{formatBaht(invoice.maintenanceTotalThb!)}
              </span>
            </div>
            <div className="mt-2 flex justify-between gap-4">
              <span className="text-muted-foreground">Borne by management</span>
              <span className="tabular-nums font-medium text-foreground">
                ฿{formatBaht(invoice.adminPayThb!)}
              </span>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Your payment below is only the customer share; management covers the subsidy above.
            </p>
          </>
        ) : null}
        <div className="mt-4 flex justify-between gap-4 border-t border-border pt-3">
          <span className="font-semibold text-foreground">Total paid</span>
          <span className="text-lg font-bold tabular-nums text-foreground">
            ฿{formatBaht(invoice.amount ?? 0)}
            <span className="ml-2 text-sm font-semibold text-muted-foreground">
              {invoice.currencyCode || "THB"}
            </span>
          </span>
        </div>
      </div>

      {invoice.remarksLines != null && invoice.remarksLines.length > 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-border bg-muted/20 px-4 py-3 text-sm text-muted-foreground">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Notes
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            {invoice.remarksLines.map((line, i) => (
              <li key={i} className="whitespace-pre-line">
                {line}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className="mt-8 text-center text-xs text-muted-foreground">
        This receipt was generated for your records. For questions, contact
        property management.
      </p>
    </div>
  );
}

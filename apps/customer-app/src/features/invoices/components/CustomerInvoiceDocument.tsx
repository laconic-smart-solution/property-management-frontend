import {
  isCustomerTaxInvoicePaid,
  type CustomerPaymentReceipt,
  type CustomerReceiptParty,
} from "@customer-app/shared/types/customer-invoice.types";
import {
  customerInvoiceStatusBadgeClass,
  customerInvoiceStatusLabel,
} from "@customer-app/shared/lib/customer-invoice-status-label";
import { cn } from "@customer-app/lib/cn";

function formatAmount(amount: number | undefined): string {
  if (amount == null || !Number.isFinite(amount)) return "—";
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatDate(iso: string | undefined): string {
  if (!iso?.trim()) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function PartyBlock({
  heading,
  party,
}: {
  heading: string;
  party?: CustomerReceiptParty;
}) {
  if (!party) return null;
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
        {heading}
      </p>
      {party.name ? (
        <p className="mt-1.5 text-sm font-semibold text-foreground">{party.name}</p>
      ) : null}
      <div className="mt-1 space-y-0.5 text-xs leading-relaxed text-muted-foreground">
        {party.address ? <p className="whitespace-pre-line">{party.address}</p> : null}
        {party.phone ? <p>{party.phone}</p> : null}
        {party.email ? <p>{party.email}</p> : null}
        {party.taxId ? <p>Tax ID: {party.taxId}</p> : null}
      </div>
    </div>
  );
}

function TotalRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex justify-between gap-3",
        strong && "border-t border-border pt-2 text-base font-semibold text-foreground",
      )}
    >
      <dt className={strong ? undefined : "text-muted-foreground"}>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

/**
 * Itemized invoice document. Unpaid rows are labelled `INVOICE NO:`; paid rows are
 * labelled `TAX INVOICE NO:` (see AGENTS.md billing terminology rules).
 */
export function CustomerInvoiceDocument({ doc }: { doc: CustomerPaymentReceipt }) {
  const paid = isCustomerTaxInvoicePaid(doc.status);
  const title = paid ? "TAX INVOICE" : "INVOICE";
  const numberLabel = paid ? "TAX INVOICE NO:" : "INVOICE NO:";
  const lines = doc.lineItems ?? [];
  const currency = doc.currencyCode || "THB";
  const remarks = doc.remarksLines ?? [];
  const hasDiscount = (doc.discount ?? 0) > 0;
  const hasMaintenanceSplit =
    doc.maintenanceTotalThb != null && doc.adminPayThb != null;

  return (
    <article
      className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      aria-label={title}
    >
      <header className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h2>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1",
                customerInvoiceStatusBadgeClass(doc.status),
              )}
            >
              {customerInvoiceStatusLabel(doc.status)}
            </span>
          </div>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-muted-foreground">{numberLabel}</dt>
            <dd className="font-mono font-medium text-foreground">
              {doc.invoiceNumber || "—"}
            </dd>
            <dt className="text-muted-foreground">Date</dt>
            <dd className="text-foreground">{formatDate(doc.bookingDate)}</dd>
            {doc.bookingReference ? (
              <>
                <dt className="text-muted-foreground">Reference</dt>
                <dd className="font-mono text-foreground">{doc.bookingReference}</dd>
              </>
            ) : null}
            {paid && doc.paidAt ? (
              <>
                <dt className="text-muted-foreground">Paid on</dt>
                <dd className="text-foreground">{formatDate(doc.paidAt)}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </header>

      <section className="grid gap-5 border-b border-border p-5 sm:grid-cols-2 sm:p-6">
        <PartyBlock heading="Seller" party={doc.seller} />
        <PartyBlock heading="Bill to" party={doc.billTo} />
      </section>

      <section className="p-5 sm:p-6">
        {lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">No line items on this document.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[32rem] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                  <th className="py-2 pr-2 font-semibold">#</th>
                  <th className="py-2 pr-3 font-semibold">Description</th>
                  <th className="py-2 text-right font-semibold">Qty</th>
                  <th className="py-2 text-right font-semibold">Unit price</th>
                  <th className="py-2 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lines.map((line, i) => (
                  <tr key={`${line.lineNo ?? i}-${i}`} className="align-top">
                    <td className="py-2.5 pr-2 tabular-nums text-muted-foreground">
                      {line.lineNo ?? i + 1}
                    </td>
                    <td className="py-2.5 pr-3">
                      <p className="font-medium text-foreground">{line.description}</p>
                      {line.descriptionDetail ? (
                        <p className="mt-0.5 text-xs whitespace-pre-line text-muted-foreground">
                          {line.descriptionDetail}
                        </p>
                      ) : null}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {line.quantity != null
                        ? `${line.quantity}${line.unit ? ` ${line.unit}` : ""}`
                        : "—"}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">
                      {formatAmount(line.unitPrice)}
                    </td>
                    <td className="py-2.5 text-right font-medium tabular-nums text-foreground">
                      {formatAmount(line.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <dl className="mt-5 ml-auto w-full max-w-xs space-y-2 text-sm">
          <TotalRow label="Subtotal" value={formatAmount(doc.subtotal)} />
          {hasDiscount ? (
            <TotalRow label="Discount" value={`-${formatAmount(doc.discount)}`} />
          ) : null}
          <TotalRow label="Before VAT" value={formatAmount(doc.beforeVat)} />
          <TotalRow
            label={`VAT${doc.vatPercent != null ? ` ${doc.vatPercent}%` : ""}`}
            value={formatAmount(doc.vatAmount)}
          />
          <TotalRow
            label="Grand total"
            value={`${currency} ${formatAmount(doc.amount)}`}
            strong
          />
        </dl>

        {hasMaintenanceSplit ? (
          <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4 text-sm">
            <p className="text-muted-foreground">
              Job total:{" "}
              <span className="font-medium text-foreground">
                {formatAmount(doc.maintenanceTotalThb)} {currency}
              </span>
            </p>
            <p className="mt-1 text-muted-foreground">
              Management share:{" "}
              <span className="font-medium text-foreground">
                {formatAmount(doc.adminPayThb)} {currency}
              </span>
            </p>
          </div>
        ) : null}
      </section>

      {remarks.length > 0 ? (
        <section className="border-t border-border p-5 sm:p-6">
          <h3 className="text-sm font-semibold text-foreground">
            Payment instructions &amp; notes
          </h3>
          <div className="mt-3 space-y-3">
            {remarks.map((text, i) => (
              <p
                key={i}
                className="rounded-xl bg-muted/40 p-3 text-xs leading-relaxed whitespace-pre-line text-foreground"
              >
                {text}
              </p>
            ))}
          </div>
        </section>
      ) : null}
    </article>
  );
}

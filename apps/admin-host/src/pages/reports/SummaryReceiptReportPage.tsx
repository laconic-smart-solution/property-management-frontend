import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { Download, Loader2 } from "lucide-react";
import { Button, Input, Label } from "@repo/ui";
import { PageHeader } from "@/components/shell/PageHeader";
import {
  TAX_INVOICE_ENTITY_TYPE_LABEL,
  type TaxInvoiceEntityType,
} from "@/pages/billing/tax-invoice-entity";
import {
  fetchSummaryReceiptPdf,
  type SummaryReceiptParams,
  type SummaryReceiptType,
} from "@/shared/api/lily-reports-api";

const RECEIPT_TYPES: { value: SummaryReceiptType; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "RECEIPT", label: "Receipt" },
  { value: "TAX_INVOICE", label: "Receipt (Tax Invoice)" },
];

const PAYMENT_METHODS = [
  { value: "BANK_TRANSFER", label: "Bank transfer" },
  { value: "CASH", label: "Cash" },
  { value: "CREDIT_CARD", label: "Credit card" },
  { value: "PROMPTPAY", label: "PromptPay" },
  { value: "PAYNI", label: "Payni" },
  { value: "OTHER", label: "Other" },
];

const SELECT_CLASS =
  "h-9 w-full rounded-md border border-stone-200 bg-white px-2.5 text-sm text-stone-800 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function Field({
  label,
  children,
}: {
  label: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children(id)}
    </div>
  );
}

export function SummaryReceiptReportPage() {
  const [form, setForm] = useState(() => {
    const now = new Date();
    return {
      from: isoDate(new Date(now.getFullYear(), now.getMonth(), 1)),
      to: isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0)),
      receiptType: "ALL" as SummaryReceiptType,
      source: "" as "" | TaxInvoiceEntityType,
      paymentMethod: "",
    };
  });
  const [pdf, setPdf] = useState<{ url: string; filename: string } | null>(null);
  const run = useMutation({
    mutationFn: (params: SummaryReceiptParams) => fetchSummaryReceiptPdf(params),
    onSuccess: (blob, params) =>
      setPdf({
        url: URL.createObjectURL(blob),
        filename: `summary-receipt-report_${params.from}_${params.to}.pdf`,
      }),
  });

  useEffect(() => {
    if (!pdf) return;
    return () => URL.revokeObjectURL(pdf.url);
  }, [pdf]);

  // The preview must never sit under filters it was not made with.
  const update = (patch: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setPdf(null);
    run.reset();
  };

  const rangeInvalid = Boolean(form.from && form.to && form.from > form.to);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (rangeInvalid) return;
    setPdf(null);
    run.mutate({
      from: form.from,
      to: form.to,
      receiptType: form.receiptType,
      source: form.source || undefined,
      paymentMethod: form.paymentMethod || undefined,
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Summary Receipt Report"
        description="Payments that have a receipt, with totals by source and payment method."
      />

      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm"
      >
        <fieldset
          disabled={run.isPending}
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          <Field label="Payment date from">
            {(id) => (
              <Input
                id={id}
                type="date"
                required
                value={form.from}
                onChange={(e) => update({ from: e.target.value })}
              />
            )}
          </Field>
          <Field label="Payment date to">
            {(id) => (
              <>
                <Input
                  id={id}
                  type="date"
                  required
                  value={form.to}
                  aria-invalid={rangeInvalid}
                  aria-describedby={rangeInvalid ? `${id}-error` : undefined}
                  onChange={(e) => update({ to: e.target.value })}
                />
                {rangeInvalid ? (
                  <p id={`${id}-error`} role="alert" className="text-sm text-rose-700">
                    Choose an end date on or after the start date.
                  </p>
                ) : null}
              </>
            )}
          </Field>
          <Field label="Receipt type">
            {(id) => (
              <select
                id={id}
                className={SELECT_CLASS}
                value={form.receiptType}
                onChange={(e) =>
                  update({ receiptType: e.target.value as SummaryReceiptType })
                }
              >
                {RECEIPT_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Source">
            {(id) => (
              <select
                id={id}
                className={SELECT_CLASS}
                value={form.source}
                onChange={(e) =>
                  update({ source: e.target.value as "" | TaxInvoiceEntityType })
                }
              >
                <option value="">All</option>
                {Object.entries(TAX_INVOICE_ENTITY_TYPE_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            )}
          </Field>
          <Field label="Payment method">
            {(id) => (
              <select
                id={id}
                className={SELECT_CLASS}
                value={form.paymentMethod}
                onChange={(e) => update({ paymentMethod: e.target.value })}
              >
                <option value="">All</option>
                {PAYMENT_METHODS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}
          </Field>
        </fieldset>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={run.isPending || rangeInvalid}>
            {run.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            {run.isPending ? "Running report…" : "Run Report"}
          </Button>
          {run.isError ? (
            <p role="alert" className="text-sm text-rose-700">{run.error.message}</p>
          ) : null}
        </div>
      </form>

      {pdf ? (
        <section aria-label="Report result" className="space-y-3">
          <div className="flex justify-end">
            <Button asChild variant="outline">
              <a href={pdf.url} download={pdf.filename}>
                <Download className="size-4" aria-hidden />
                Download PDF
              </a>
            </Button>
          </div>
          <iframe
            title="Summary Receipt Report preview"
            src={pdf.url}
            className="h-[80vh] w-full rounded-xl border border-stone-200 bg-white"
          />
        </section>
      ) : null}
    </div>
  );
}

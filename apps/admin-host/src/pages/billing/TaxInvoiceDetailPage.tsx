import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  type TaxInvoiceDetail,
  getTaxInvoiceById,
} from "@/shared/api/lily-tax-invoice-api";
import { mapTaxInvoiceDetailToFormValues } from "@/pages/billing/tax-invoice-detail-mapper";
import { InvoicePreview } from "@/features/billing/component/Invoice";
import { PageHeader } from "@/components/shell/PageHeader";
import type { TaxInvoiceFormValues } from "@/pages/billing/tax-invoice-form.schema";
import { Button, cn, Skeleton } from "@repo/ui";
import { ArrowLeft } from "lucide-react";

function statusBadgeClass(status: string | null | undefined) {
  const s = status ?? "";
  if (s === "PAID" || s === "ISSUED") {
    return "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200";
  }
  if (s === "CANCELLED" || s === "FAILED" || s === "REFUNDED") {
    return "bg-rose-50 text-rose-800 ring-1 ring-rose-200";
  }
  if (s === "DRAFT" || s === "PENDING") {
    return "bg-slate-50 text-slate-800 ring-1 ring-slate-200";
  }
  if (s === "OVERDUE") {
    return "bg-orange-50 text-orange-900 ring-1 ring-orange-200";
  }
  return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
}

function formatIsoInstant(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

function MetaBlock({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <div className="text-xs font-medium text-stone-500">{label}</div>
      <div
        className={cn(
          "mt-0.5 text-sm text-stone-900",
          mono && "font-mono text-xs wrap-break-words",
        )}
      >
        {value}
      </div>
    </div>
  );
}

export function TaxInvoiceDetailPage() {
  const { invoiceId: invoiceIdParam } = useParams<{ invoiceId: string }>();
  const invoiceId = Number(invoiceIdParam);

  const [detail, setDetail] = useState<TaxInvoiceDetail | null>(null);
  const [previewValues, setPreviewValues] = useState<TaxInvoiceFormValues | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const validId = useMemo(
    () => Number.isFinite(invoiceId) && invoiceId > 0,
    [invoiceId],
  );

  useEffect(() => {
    if (!validId) {
      setLoading(false);
      setError(null);
      setDetail(null);
      setPreviewValues(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    void getTaxInvoiceById(invoiceId)
      .then((d) => {
        if (cancelled) return;
        setDetail(d);
        setPreviewValues(mapTaxInvoiceDetailToFormValues(d));
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(axiosErrorMessage(e, "Failed to load tax invoice"));
          setDetail(null);
          setPreviewValues(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [validId, invoiceId]);

  if (!validId) {
    return (
      <div className="space-y-4">
        <PageHeader
          breadcrumbs={[{ label: "Billing & Payment" }, { label: "Invalid invoice" }]}
          title="Invalid link"
        />
        <Button asChild variant="outline" size="sm">
          <Link to="/billing">
            <ArrowLeft className="size-4" />
            Back to tax invoices
          </Link>
        </Button>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-9 w-2/3 max-w-md" />
        <div className="grid gap-6 lg:grid-cols-[minmax(280px,380px)_1fr]">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="min-h-[480px] rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !detail || !previewValues) {
    return (
      <div className="space-y-4">
        <PageHeader
          breadcrumbs={[{ label: "Billing & Payment" }, { label: "Tax invoice" }]}
          title="Could not load invoice"
        />
        <p className="text-sm text-destructive">{error ?? "Unknown error."}</p>
        <Button asChild variant="outline" size="sm">
          <Link to="/billing">
            <ArrowLeft className="size-4" />
            Back to tax invoices
          </Link>
        </Button>
      </div>
    );
  }

  const titleNo =
    detail.document?.taxInvoiceNumber?.trim() || `Tax invoice #${detail.id}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          breadcrumbs={[{ label: "Billing & Payment" }, { label: titleNo }]}
          title="Tax invoice"
          description="Read-only view — same layout as the issued document preview in the wizard."
        />
        <Button asChild variant="outline" className="shrink-0">
          <Link to="/billing">
            <ArrowLeft className="size-4" />
            Back to list
          </Link>
        </Button>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(280px,380px)_1fr]">
        <aside className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold",
                statusBadgeClass(detail.status),
              )}
            >
              {detail.status ?? "—"}
            </span>
            <span className="text-xs text-stone-500">id #{detail.id}</span>
          </div>
          <div className="space-y-3 border-t border-stone-100 pt-3">
            <MetaBlock
              label="Document date"
              value={detail.document?.documentDate?.trim() || "—"}
            />
            <MetaBlock
              label="Customer"
              value={detail.customer?.name?.trim() || "—"}
            />
            <MetaBlock
              label="Grand total (THB)"
              value={String(detail.grandTotal ?? "—")}
              mono
            />
            <MetaBlock
              label="Paid at"
              value={formatIsoInstant(detail.paidAt ?? undefined)}
            />
            <MetaBlock
              label="Booking"
              value={
                detail.bookingId != null
                  ? `Booking #${detail.bookingId}`
                  : detail.document?.linkedBookingReference?.trim() ||
                    detail.document?.linkedBookingId?.trim() ||
                    "—"
              }
            />
            {detail.paymentProvider ? (
              <MetaBlock label="Payment provider" value={detail.paymentProvider} />
            ) : null}
            {detail.organizationId != null ? (
              <MetaBlock
                label="Organization id"
                value={String(detail.organizationId)}
                mono
              />
            ) : null}
          </div>
        </aside>

        <div className="min-w-0 overflow-auto rounded-xl border border-stone-200 bg-stone-50/80 p-3 shadow-inner sm:p-4">
          <div className="mx-auto w-full max-w-[880px] overflow-auto">
            <InvoicePreview data={previewValues} minLineRows={2} className="shadow-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

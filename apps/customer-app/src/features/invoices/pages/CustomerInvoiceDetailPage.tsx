import { useEffect } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { appHref } from "@customer-app/shared/lib/app-href";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Button, Skeleton, showToast } from "@repo/ui";
import { BookingInvoiceSection } from "@customer-app/features/booking/components/BookingInvoiceSection";
import { CustomerInvoiceDocument } from "@customer-app/features/invoices/components/CustomerInvoiceDocument";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerInvoiceService } from "@customer-app/shared/services/customer-invoice.service";
import {
  useCheckoutMyInvoice,
  useCustomerInvoiceDocument,
} from "@customer-app/shared/queries/customer-invoice.query";

export function CustomerInvoiceDetailPage() {
  const { invoiceId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const qc = useQueryClient();
  const parsed =
    invoiceId != null && /^\d+$/.test(invoiceId)
      ? Number.parseInt(invoiceId, 10)
      : NaN;
  const id = Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;

  const invoiceQuery = useCustomerInvoiceDocument(id);
  const doc = invoiceQuery.data ?? null;
  const checkoutMutation = useCheckoutMyInvoice();

  // If buyer returned from Payni hosted checkout (?status=SUCCESS&transId=...)
  useEffect(() => {
    const status = searchParams.get("status");
    if (id != null && (status === "SUCCESS" || status === "COMPLETED")) {
      void (async () => {
        await customerInvoiceService.confirmPaymentMine(id);
        void qc.invalidateQueries({ queryKey: customerKeys.invoices.all() });
        showToast.success({ title: "Payment received" });
        const next = new URLSearchParams(searchParams);
        next.delete("status");
        next.delete("transId");
        setSearchParams(next, { replace: true });
      })();
    }
  }, [id, searchParams, setSearchParams, qc]);

  if (invoiceId != null && id == null) {
    return <Navigate to={appHref("invoices")} replace />;
  }

  return (
    <div className="space-y-6 pb-8">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-2">
        <Link to={appHref("invoices")}>
          <ArrowLeft className="size-4" />
          All invoices
        </Link>
      </Button>

      {invoiceQuery.isPending ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <Skeleton className="h-[480px] w-full rounded-2xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      ) : invoiceQuery.isError || !doc ? (
        <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 text-sm text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
          <p>
            We couldn&apos;t load this invoice. It may have been removed, or try again
            shortly.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <CustomerInvoiceDocument doc={doc} />
          <div className="lg:sticky lg:top-24">
            <BookingInvoiceSection
              variant="section"
              bookingReferenceDisplay={
                doc.bookingReference || (id != null ? `INV-${id}` : "—")
              }
              invoiceReferenceLabel="Reference"
              invoice={doc}
              invoiceLoading={false}
              checkoutInvoiceMutation={checkoutMutation}
            />
          </div>
        </div>
      )}
    </div>
  );
}

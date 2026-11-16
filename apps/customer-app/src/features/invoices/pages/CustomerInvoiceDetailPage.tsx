import { useEffect } from "react";
import { Link, Navigate, useParams, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { appHref } from "@customer-app/shared/lib/app-href";
import { ArrowLeft } from "lucide-react";
import { Button, showToast } from "@repo/ui";
import { BookingInvoiceSection } from "@customer-app/features/booking/components/BookingInvoiceSection";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import { customerInvoiceService } from "@customer-app/shared/services/customer-invoice.service";

import {
  useCheckoutMyInvoice,
  useCustomerInvoiceMineSummary,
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

  const invoiceQuery = useCustomerInvoiceMineSummary(id);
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
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-2">
        <Link to={appHref("invoices")}>
          <ArrowLeft className="size-4" />
          All invoices
        </Link>
      </Button>

      <BookingInvoiceSection
        variant="section"
        bookingReferenceDisplay={
          invoiceQuery.data?.bookingReference?.trim()
            ? invoiceQuery.data.bookingReference
            : id != null
              ? `INV-${id}`
              : "—"
        }
        invoiceReferenceLabel="Document ref."
        invoice={invoiceQuery.data ?? null}
        invoiceLoading={invoiceQuery.isPending}
        checkoutInvoiceMutation={checkoutMutation}
      />
    </div>
  );
}

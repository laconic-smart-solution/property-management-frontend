import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { Button } from "@repo/ui";
import { BookingInvoiceSection } from "@customer-app/features/booking/components/BookingInvoiceSection";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import {
  useCheckoutMyInvoice,
  useConfirmMyInvoicePaid,
  useCustomerInvoiceMineSummary,
} from "@customer-app/shared/queries/customer-invoice.query";

export function CustomerInvoiceDetailPage() {
  const { orgHref } = useCustomerOrganization();
  const { invoiceId } = useParams();
  const parsed =
    invoiceId != null && /^\d+$/.test(invoiceId)
      ? Number.parseInt(invoiceId, 10)
      : NaN;
  const id = Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;

  const invoiceQuery = useCustomerInvoiceMineSummary(id);
  const checkoutMutation = useCheckoutMyInvoice();
  const confirmPaidMutation = useConfirmMyInvoicePaid();

  if (invoiceId != null && id == null) {
    return <Navigate to={orgHref("invoices")} replace />;
  }

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2 gap-2">
        <Link to={orgHref("invoices")}>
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
        confirmInvoicePaidMutation={confirmPaidMutation}
      />
    </div>
  );
}

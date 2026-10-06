import { Link, useParams } from "react-router-dom";
import { appHref } from "@customer-app/shared/lib/app-href";
import { ArrowLeft } from "lucide-react";
import { Button, Skeleton } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { PaymentReceiptDocument } from "@customer-app/features/booking/components/PaymentReceiptDocument";
import { parseLeaseContractRouteId } from "@customer-app/features/leases/lib/parse-lease-route-id";
import { useCustomerLeaseContract } from "@customer-app/shared/queries/customer-lease-contract.query";
import { useMyMaintenanceTicketReceipt } from "@customer-app/shared/queries/customer-invoice.query";


export function MaintenancePaymentReceiptPage() {  const { leaseId, ticketId } = useParams();
  const contractId = parseLeaseContractRouteId(leaseId);
  const leaseQuery = useCustomerLeaseContract(contractId);
  const contract = leaseQuery.data;

  const numericTicketId = ticketId ? Number(ticketId) : NaN;
  const resolvedTicketId =
    Number.isFinite(numericTicketId) && numericTicketId > 0
      ? numericTicketId
      : undefined;

  const receiptQuery = useMyMaintenanceTicketReceipt(resolvedTicketId);
  const invoice = receiptQuery.data ?? null;

  const idStr = contractId != null ? String(contractId) : "";

  if (!ticketId?.trim()) {
    return <p className="text-sm text-destructive">Missing request in URL.</p>;
  }

  if (leaseQuery.isError) {
    return (
      <p className="text-sm text-destructive">
        {extractApiErrorMessage(leaseQuery.error)}
      </p>
    );
  }

  if (leaseQuery.isPending || !contract) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (receiptQuery.isPending) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="w-fit gap-1.5">
          <Link to={appHref(`leases/${idStr}/maintenance/${ticketId}`)}>
            <ArrowLeft className="size-4" />
            Back to request
          </Link>
        </Button>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (receiptQuery.isError) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="w-fit gap-1.5">
          <Link to={appHref(`leases/${idStr}/maintenance/${ticketId}`)}>
            <ArrowLeft className="size-4" />
            Back to request
          </Link>
        </Button>
        <p className="text-sm text-destructive">
          {extractApiErrorMessage(receiptQuery.error)}
        </p>
      </div>
    );
  }

  if (!invoice || invoice.status !== "PAID") {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="w-fit gap-1.5">
          <Link to={appHref(`leases/${idStr}/maintenance/${ticketId}`)}>
            <ArrowLeft className="size-4" />
            Back to request
          </Link>
        </Button>
        <div className="rounded-xl border border-border bg-card p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-foreground">
            Receipt not available
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            A payment receipt appears after the invoice is marked paid.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 w-fit gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <Link to={appHref(`leases/${idStr}/maintenance/${ticketId}`)}>
          <ArrowLeft className="size-4" />
          Back to request
        </Link>
      </Button>

      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          Payment receipt
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {invoice.invoiceNumber} · {invoice.bookingReference}
        </p>
      </div>

      <PaymentReceiptDocument invoice={invoice} booking={null} />
    </div>
  );
}

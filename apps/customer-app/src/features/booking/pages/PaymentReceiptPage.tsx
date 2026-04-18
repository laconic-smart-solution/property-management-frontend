import { useCallback, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Download } from "lucide-react";
import { Button, showToast, Skeleton } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { PaymentReceiptDocument } from "@customer-app/features/booking/components/PaymentReceiptDocument";
import { downloadReceiptPdf } from "@customer-app/features/booking/lib/download-receipt-pdf";
import { useMyCustomerBooking } from "@customer-app/shared/queries/customer-booking.query";
import { useMyBookingReceipt } from "@customer-app/shared/queries/customer-invoice.query";

export function PaymentReceiptPage() {
  const { bookingId } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingId, {
    enabled: Boolean(bookingId?.trim()),
  });
  const booking = bookingQuery.data ?? null;
  const numericBookingId = booking?.id ? Number(booking.id) : undefined;
  const resolvedId =
    typeof numericBookingId === "number" && Number.isFinite(numericBookingId)
      ? numericBookingId
      : undefined;
  const invoiceQuery = useMyBookingReceipt(resolvedId);
  const invoice = invoiceQuery.data ?? null;

  const receiptRef = useRef<HTMLDivElement>(null);
  const [pdfBusy, setPdfBusy] = useState(false);

  const handleDownloadPdf = useCallback(async () => {
    if (!invoice) return;
    const safeName = (invoice.invoiceNumber || `booking-${booking?.id || "receipt"}`)
      .replace(/[^\w.-]+/g, "_")
      .slice(0, 80);
    setPdfBusy(true);
    try {
      const receiptUrl = invoice.receiptPdfUrl?.trim();
      if (receiptUrl) {
        const link = document.createElement("a");
        link.href = receiptUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.download = `receipt-${safeName}.pdf`;
        document.body.append(link);
        link.click();
        link.remove();
        showToast.success({ title: "Receipt download started" });
        return;
      }

      const el = receiptRef.current;
      if (!el) return;
      await downloadReceiptPdf(el, `receipt-${safeName}.pdf`);
      showToast.success({ title: "Receipt downloaded" });
    } catch (e: unknown) {
      showToast.error({
        title: "Could not create PDF",
        description: extractApiErrorMessage(e),
      });
    } finally {
      setPdfBusy(false);
    }
  }, [invoice, booking?.id]);

  if (!bookingId?.trim()) {
    return (
      <p className="text-sm text-destructive">Missing booking in URL.</p>
    );
  }

  if (bookingQuery.isError) {
    return (
      <p className="text-sm text-destructive">
        {extractApiErrorMessage(bookingQuery.error)}
      </p>
    );
  }

  if (bookingQuery.isPending || !booking) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (invoiceQuery.isPending) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="w-fit gap-1.5">
          <Link to={`/bookings/${booking.id}`}>
            <ArrowLeft className="size-4" />
            Back to booking
          </Link>
        </Button>
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (invoiceQuery.isError) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="w-fit gap-1.5">
          <Link to={`/bookings/${booking.id}`}>
            <ArrowLeft className="size-4" />
            Back to booking
          </Link>
        </Button>
        <p className="text-sm text-destructive">
          {extractApiErrorMessage(invoiceQuery.error)}
        </p>
      </div>
    );
  }

  if (!invoice || invoice.status !== "PAID") {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pb-8">
        <Button asChild variant="ghost" size="sm" className="w-fit gap-1.5">
          <Link to={`/bookings/${booking.id}`}>
            <ArrowLeft className="size-4" />
            Back to booking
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
    <div className="mx-auto max-w-2xl space-y-6 pb-10">
      <Button
        asChild
        variant="ghost"
        size="sm"
        className="-ml-2 w-fit gap-1.5 text-muted-foreground hover:text-foreground"
      >
        <Link to={`/bookings/${booking.id}`}>
          <ArrowLeft className="size-4" />
          Back to booking
        </Link>
      </Button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Payment receipt
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {invoice.invoiceNumber} · {invoice.bookingReference}
          </p>
        </div>
        <Button
          type="button"
          className="w-full gap-2 bg-[#E7AE59] font-semibold text-white hover:bg-[#D49A42] sm:w-auto"
          disabled={pdfBusy}
          onClick={() => void handleDownloadPdf()}
        >
          <Download className="size-4" />
          {pdfBusy ? "Preparing PDF…" : "Download PDF"}
        </Button>
      </div>

      <PaymentReceiptDocument
        ref={receiptRef}
        invoice={invoice}
        booking={booking}
      />
    </div>
  );
}

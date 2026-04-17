import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Banknote,
  Calendar,
  Clock,
  Hash,
  Pencil,
  XCircle,
} from "lucide-react";
import { Button, cn, showToast, Skeleton } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import type { CustomerBooking } from "@repo/booking-reservation";
import { ConfirmAlertDialog } from "@customer-app/components/ConfirmAlertDialog";
import { UnitImageHeroDialog } from "@customer-app/features/explore/components/UnitImageHeroDialog";
import {
  customerStatusLabel,
  formatBookingDateLabel,
  formatSlotsRangeAmPm,
} from "@customer-app/features/booking/lib/customer-booking-display";
import {
  useExploreSpace,
  useExploreUnitImageUrls,
} from "@customer-app/shared/queries/customer-explore.query";
import {
  useCancelMyCustomerBooking,
  useMyCustomerBooking,
} from "@customer-app/shared/queries/customer-booking.query";
import {
  useCheckoutMyInvoice,
  useMyBookingInvoice,
} from "@customer-app/shared/queries/customer-invoice.query";

function statusBadgeClass(status: CustomerBooking["status"]): string {
  switch (status) {
    case "CONFIRMED":
      return "bg-emerald-50 text-emerald-900 ring-emerald-200/80";
    case "PENDING_APPROVAL":
      return "bg-amber-50 text-amber-900 ring-amber-200/80";
    case "CANCELLED":
      return "bg-muted text-muted-foreground ring-border";
    case "REJECTED":
      return "bg-destructive/10 text-destructive ring-destructive/20";
    default:
      return "bg-muted text-foreground ring-border";
  }
}

/** Property unit id for explore APIs: prefer API `prtyUnitId`, else numeric `unitId` string. */
function exploreUnitRouteId(booking: CustomerBooking | null): {
  key: string;
  enabled: boolean;
} {
  if (!booking) return { key: "", enabled: false };
  if (booking.prty_unit_id != null) {
    return { key: String(booking.prty_unit_id), enabled: true };
  }
  const u = booking.unit_id?.trim() ?? "";
  if (!u) return { key: "", enabled: false };
  const numericUnitOnly = /^\d+$/.test(u);
  return { key: u, enabled: numericUnitOnly };
}

export function BookingDetailPage() {
  const { bookingId } = useParams();
  const bookingQuery = useMyCustomerBooking(bookingId);
  const booking = bookingQuery.data ?? null;
  const { key: exploreUnitKey, enabled: exploreEnabled } =
    exploreUnitRouteId(booking);

  const spaceQuery = useExploreSpace(exploreUnitKey, {
    enabled: exploreEnabled,
  });
  const unitImagesQuery = useExploreUnitImageUrls(exploreUnitKey, {
    enabled: exploreEnabled,
  });

  const loading = bookingQuery.isPending;
  const error = bookingQuery.isError
    ? extractApiErrorMessage(bookingQuery.error)
    : null;
  const [cancelOpen, setCancelOpen] = useState(false);
  const cancelBookingMutation = useCancelMyCustomerBooking();
  const bookingNumericId = booking?.id ? Number(booking.id) : undefined;
  const resolvedBookingId =
    typeof bookingNumericId === "number" && Number.isFinite(bookingNumericId)
      ? bookingNumericId
      : undefined;
  const invoiceQuery = useMyBookingInvoice(resolvedBookingId);
  const checkoutInvoiceMutation = useCheckoutMyInvoice();

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
          <Skeleton className="h-40 w-full rounded-none md:h-48" />
          <div className="space-y-4 p-5">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-destructive/10">
          <XCircle className="size-6 text-destructive" />
        </div>
        <div>
          <h1 className="text-lg font-semibold text-foreground">
            Booking unavailable
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {error ??
              "We could not find this booking. It may have been removed or the link is wrong."}
          </p>
        </div>
        <Button asChild variant="outline" className="w-full sm:w-auto">
          <Link to="/bookings">Back to bookings</Link>
        </Button>
      </div>
    );
  }

  const b = booking;
  const statusLabel = customerStatusLabel(b.status).toUpperCase();
  const canModify = b.status === "PENDING_APPROVAL" || b.status === "CONFIRMED";
  const refDisplay = b.booking_reference || b.id;
  const invoice = invoiceQuery.data;
  const invoiceStatus = invoice?.status ?? "PENDING";
  const canPayInvoice = invoiceStatus === "PENDING" && typeof invoice?.id === "number";

  const space = spaceQuery.data;
  const unitImageUrls = unitImagesQuery.data ?? [];
  const imagesLoading = unitImagesQuery.isPending;
  const spaceTitle = space?.name?.trim() || `Unit ${b.unit_id}`;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="-ml-2 w-fit gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <Link to="/bookings">
            <ArrowLeft className="size-4" />
            Bookings
          </Link>
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-linear-to-b from-card to-muted/20 shadow-sm">
        <div className="border-b border-border/80 bg-card/80 px-5 py-5 sm:px-8 sm:py-6">
          <div className="flex flex-wrap items-center gap-2 gap-y-3">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide ring-1",
                statusBadgeClass(b.status),
              )}
            >
              {statusLabel}
            </span>
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Hash className="size-3.5 opacity-70" />
              <span className="font-mono text-xs sm:text-sm">{refDisplay}</span>
            </span>
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Booking details
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Review your reservation, schedule, and total before your visit.
          </p>
        </div>

        <div className="grid gap-0 md:grid-cols-[minmax(0,280px)_1fr] md:items-stretch">
          <div className="border-b border-border bg-muted/30 p-5 md:border-b-0 md:border-r">
            <div className="overflow-hidden rounded-xl border border-border bg-background shadow-sm">
              <UnitImageHeroDialog
                imageUrls={unitImageUrls}
                spaceTitle={spaceTitle}
                isLoading={imagesLoading}
                wrapperClassName="group relative block w-full overflow-hidden rounded-xl"
                previewImgClassName="aspect-5/4 w-full object-cover transition-transform duration-200 group-hover:scale-[1.01]"
                skeletonClassName="aspect-5/4 min-h-48 w-full rounded-none border-0"
                className="rounded-none border-0"
              />
            </div>
          </div>
          <div className="flex flex-col justify-center p-5 sm:p-8">
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              Space
            </p>
            <p className="mt-1 text-xl font-semibold text-foreground">
              {spaceTitle}
            </p>
            {space ? (
              <p className="mt-1 text-sm text-muted-foreground">
                {space.projectName} · {space.buildingName} · {space.floorLabel}
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <Clock className="size-4 shrink-0 text-primary/80" />
              <span>
                {b.slots.length > 0 ? (
                  <span className="font-medium text-foreground">
                    {formatSlotsRangeAmPm(b.slots)}
                  </span>
                ) : (
                  "—"
                )}
              </span>
            </div>
            {b.need_approval ? (
              <p className="mt-4 rounded-lg border border-amber-200/80 bg-amber-50/80 px-3 py-2 text-xs text-amber-950">
                This booking may require manager approval before it is
                confirmed.
              </p>
            ) : null}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Calendar className="size-4" />
            </span>
            <h2 className="text-sm font-semibold text-foreground">Schedule</h2>
          </div>
          <p className="mt-4 text-lg font-medium text-foreground">
            {formatBookingDateLabel(b.booking_date)}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Local date for your booking
          </p>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Banknote className="size-4" />
            </span>
            <h2 className="text-sm font-semibold text-foreground">Pricing</h2>
          </div>
          <p className="mt-4 text-lg font-medium tabular-nums text-foreground">
            ฿
            {b.total_price.toLocaleString(undefined, {
              minimumFractionDigits: 0,
              maximumFractionDigits: 2,
            })}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Total · {b.currency_code}
          </p>
        </section>
      </div>

      {b.status === "CONFIRMED" ? (
        <section className="rounded-2xl border border-border bg-card p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Invoice</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Billing for this confirmed booking.
              </p>
            </div>
            {invoiceQuery.isPending ? (
              <span className="text-xs text-muted-foreground">Loading...</span>
            ) : null}
          </div>
          {!invoice ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Invoice is being prepared. Please check again shortly.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-foreground">
                <span className="text-muted-foreground">Invoice No:</span>{" "}
                {invoice.invoiceNumber || "-"}
              </p>
              <p className="text-sm text-foreground">
                <span className="text-muted-foreground">Amount:</span>{" "}
                {invoice.currencyCode || "THB"} {invoice.amount ?? 0}
              </p>
              <p className="text-sm text-foreground">
                <span className="text-muted-foreground">Status:</span> {invoiceStatus}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="default"
                  disabled={!canPayInvoice || checkoutInvoiceMutation.isPending}
                  onClick={async () => {
                    if (!invoice?.id) return;
                    try {
                      const checkout = await checkoutInvoiceMutation.mutateAsync({
                        invoiceId: invoice.id,
                      });
                      if (checkout.redirectUrl?.trim()) {
                        window.open(checkout.redirectUrl, "_blank");
                        showToast.success({ title: "Redirecting to Payni" });
                      }
                    } catch (error: unknown) {
                      showToast.error({
                        title: "Could not start payment",
                          description: extractApiErrorMessage(error),
                      });
                    }
                  }}
                >
                  Pay invoice
                </Button>
                {invoice.invoicePdfUrl?.trim() ? (
                  <Button asChild variant="outline">
                    <a href={invoice.invoicePdfUrl} target="_blank" rel="noreferrer">
                      View PDF
                    </a>
                  </Button>
                ) : null}
              </div>
            </div>
          )}
        </section>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row">
        {canModify ? (
          <Button
            asChild
            variant="default"
            className="flex-1 gap-2 sm:min-h-11"
          >
            <Link to={`/bookings/${b.id}/modify`}>
              <Pencil className="size-4" />
              Modify booking
            </Link>
          </Button>
        ) : (
          <Button variant="secondary" className="flex-1" disabled>
            Modify unavailable
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          className="flex-1 gap-2 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive sm:min-h-11"
          disabled={!canModify}
          onClick={() => setCancelOpen(true)}
        >
          <XCircle className="size-4" />
          Cancel booking
        </Button>
      </div>

      <ConfirmAlertDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancel this booking?"
        description={`This will cancel your reservation for unit ${b.unit_id} on ${formatBookingDateLabel(
          b.booking_date,
        )} (${formatSlotsRangeAmPm(b.slots) || "selected times"}). This cannot be undone.`}
        confirmLabel="Yes, cancel"
        cancelLabel="Keep booking"
        destructive
        pending={cancelBookingMutation.isPending}
        onConfirm={async () => {
          try {
            const updated = await cancelBookingMutation.mutateAsync({
              bookingId: b.id,
            });
            if (!updated) {
              throw new Error("Empty response");
            }
            showToast.success({ title: "Booking cancelled" });
          } catch (e: unknown) {
            showToast.error({
              title: "Could not cancel booking",
              description: extractApiErrorMessage(e),
            });
            throw e;
          }
        }}
      />
    </div>
  );
}

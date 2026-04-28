import { Button } from "@repo/ui";
import { Building2, FileText, UserRound } from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { bookingService } from "../shared/services/booking.service";
import type { CustomerBooking, CustomerBookingStatus } from "../shared/types/booking.types";

function customerStatusBadgeClass(status: CustomerBookingStatus): string {
  const map: Record<CustomerBookingStatus, string> = {
    PENDING_APPROVAL: "bg-orange-50 text-orange-700",
    APPROVED: "bg-sky-50 text-sky-700",
    CONFIRMED: "bg-teal-50 text-teal-700",
    CANCELLED: "bg-red-50 text-red-700",
    REJECTED: "bg-stone-100 text-stone-700",
  };
  return map[status];
}

function formatCustomerStatus(status: CustomerBookingStatus): string {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

function formatDateTime(value: string): string {
  if (!value) return "-";
  try {
    return new Date(value).toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return value;
  }
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <p className="text-sm">
      <span className="text-stone-500">{label}:</span>{" "}
      <span className="text-stone-900">{value}</span>
    </p>
  );
}

export function CustomerBookingDetailPage() {
  const { bookingId = "" } = useParams();
  const location = useLocation();
  const stateBooking = (location.state as { booking?: CustomerBooking } | null)?.booking ?? null;
  const [booking, setBooking] = useState<CustomerBooking | null>(stateBooking);
  const [loading, setLoading] = useState(stateBooking == null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!bookingId) return;
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .getCustomerBookingByIdAdmin(bookingId)
      .then((row) => {
        if (cancelled) return;
        setBooking(row ?? null);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setLoadError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [bookingId]);

  if (loading) {
    return (
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-sm text-stone-500">Loading booking detail...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-4 rounded-xl border border-red-200 bg-red-50 p-6">
        <p className="text-sm text-red-800">{loadError}</p>
        <Button asChild variant="outline" size="sm">
          <Link to="/bookings/customer-bookings">Back to bookings list</Link>
        </Button>
      </div>
    );
  }

  if (!booking || booking.id !== bookingId) {
    return (
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-6">
        <p className="text-sm text-stone-500">Booking not found.</p>
        <Button asChild variant="outline" size="sm">
          <Link to="/bookings/customer-bookings">Back to bookings list</Link>
        </Button>
      </div>
    );
  }

  const invoiceQuery = new URLSearchParams({
    bookingReference: booking.booking_reference || booking.id,
    bookingId: booking.id,
  }).toString();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm text-stone-500">Bookings</p>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-semibold text-stone-900">Booking detail</h1>
            <span
              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${customerStatusBadgeClass(booking.status)}`}
            >
              {formatCustomerStatus(booking.status)}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link to="/bookings/customer-bookings">Back</Link>
          </Button>
          {booking.status === "CANCELLED" ? (
            <Button variant="outline" size="sm" disabled>
              <FileText className="size-3.5" />
              Tax invoice
            </Button>
          ) : (
            <Button variant="outline" size="sm" asChild>
              <Link to={`/billing/tax-invoice/new?${invoiceQuery}`}>
                <FileText className="size-3.5" />
                Tax invoice
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-xl border border-stone-200 bg-white p-4 md:col-span-2">
          <h2 className="text-sm font-semibold text-stone-900">Booking overview</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Info label="Reference" value={booking.booking_reference || booking.id} />
            <Info label="Booking date" value={booking.booking_date || "-"} />
            <Info label="Need approval" value={booking.need_approval ? "Yes" : "No"} />
            <Info
              label="Amount"
              value={`฿${booking.total_price.toLocaleString()} ${booking.currency_code}`}
            />
            <Info label="Created at" value={formatDateTime(booking.created_at || "")} />
            <Info
              label="Slots"
              value={booking.slots.length > 0 ? booking.slots.join(", ") : "-"}
            />
          </div>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
              <Building2 className="size-4 text-stone-500" />
              Unit information
            </h2>
            {booking.prty_unit_id != null ? (
              <Button size="sm" variant="outline" asChild>
                <Link to={`/properties/units/${booking.prty_unit_id}`}>View unit detail</Link>
              </Button>
            ) : null}
          </div>
          <div className="mt-3 space-y-2">
            <Info label="Unit ID" value={booking.unit_id || "-"} />
            <Info label="Unit name" value={booking.unit_name || "-"} />
            <Info
              label="Property unit ID"
              value={booking.prty_unit_id != null ? String(booking.prty_unit_id) : "-"}
            />
          </div>
        </section>

        <section className="rounded-xl border border-stone-200 bg-white p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-1.5 text-sm font-semibold text-stone-900">
              <UserRound className="size-4 text-stone-500" />
              Customer information
            </h2>
            {booking.customer_id ? (
              <Button size="sm" variant="outline" asChild>
                <Link to={`/tenants/${booking.customer_id}`}>View customer detail</Link>
              </Button>
            ) : null}
          </div>
          <div className="mt-3 space-y-2">
            <Info label="Name" value={booking.customer_name || "-"} />
            <Info label="Email" value={booking.customer_email || "-"} />
          </div>
        </section>
      </div>
    </div>
  );
}

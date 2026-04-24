import type { CustomerBooking } from "@repo/booking-reservation";
import {
  type CustomerInvoice,
  isCustomerTaxInvoiceUnpaidForModifyCancel,
} from "@customer-app/shared/types/customer-invoice.types";

/** Local calendar YYYY-MM-DD (user's timezone). */
export function localTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** True when `booking_date` is the same local calendar day as today. */
export function isBookingDateTodayLocal(bookingDate: string): boolean {
  const part = bookingDate.trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(part)) return false;
  return part === localTodayIso();
}

function confirmedInvoiceAllowsModifyCancel(
  invoice: CustomerInvoice | null | undefined,
  invoicePending: boolean,
  invoiceError: boolean,
): boolean {
  if (invoicePending) return false;
  if (invoiceError) return false;
  return isCustomerTaxInvoiceUnpaidForModifyCancel(invoice?.status);
}

export function canCustomerModifyOrCancelBooking(params: {
  status: CustomerBooking["status"];
  bookingDate: string;
  invoice: CustomerInvoice | null | undefined;
  invoicePending: boolean;
  invoiceError: boolean;
}): boolean {
  const { status, bookingDate, invoice, invoicePending, invoiceError } = params;
  if (
    status !== "PENDING_APPROVAL" &&
    status !== "APPROVED" &&
    status !== "CONFIRMED"
  ) {
    return false;
  }
  if (isBookingDateTodayLocal(bookingDate)) return false;
  if (status === "CONFIRMED") {
    return confirmedInvoiceAllowsModifyCancel(
      invoice,
      invoicePending,
      invoiceError,
    );
  }
  return true;
}

export function customerModifyCancelBlockedReason(params: {
  status: CustomerBooking["status"];
  bookingDate: string;
  invoice: CustomerInvoice | null | undefined;
  invoicePending: boolean;
  invoiceError: boolean;
}): string | null {
  const { status, bookingDate, invoice, invoicePending, invoiceError } =
    params;
  if (
    status !== "PENDING_APPROVAL" &&
    status !== "APPROVED" &&
    status !== "CONFIRMED"
  ) {
    return null;
  }
  if (isBookingDateTodayLocal(bookingDate)) {
    return "Modify and cancel are not available on the day of your booking.";
  }
  if (status === "CONFIRMED") {
    if (invoicePending) return "Checking your invoice…";
    if (invoiceError) {
      return "We could not load your invoice. Try again in a moment.";
    }
    if (!invoice) {
      return "Modify and cancel are available once you have an unpaid invoice for this booking.";
    }
    if (!isCustomerTaxInvoiceUnpaidForModifyCancel(invoice.status)) {
      return "Modify and cancel are only available while your invoice is unpaid.";
    }
  }
  return null;
}

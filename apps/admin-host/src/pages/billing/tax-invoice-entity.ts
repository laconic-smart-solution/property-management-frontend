/** Lily tax invoice polymorphic source — matches `TaxInvoiceListPageFilter.entityType`. */
export const TAX_INVOICE_ENTITY_TYPES = [
  "CUSTOMER_BOOKING",
  "BOOKING_CONTRACT",
  "SERVICE_OFFER",
  "SERVICE_CONTRACT",
  "RENTAL_CONTRACT",
  "MAINTENANCE_TICKET",
  "SMALL_SERVICE",
] as const;

export type TaxInvoiceEntityType = (typeof TAX_INVOICE_ENTITY_TYPES)[number];

export function isTaxInvoiceEntityType(s: string | null | undefined): s is TaxInvoiceEntityType {
  return (
    s === "CUSTOMER_BOOKING" ||
    s === "BOOKING_CONTRACT" ||
    s === "SERVICE_OFFER" ||
    s === "SERVICE_CONTRACT" ||
    s === "RENTAL_CONTRACT" ||
    s === "MAINTENANCE_TICKET" ||
    s === "SMALL_SERVICE"
  );
}

export const TAX_INVOICE_ENTITY_TYPE_LABEL: Record<TaxInvoiceEntityType, string> = {
  CUSTOMER_BOOKING: "Customer booking",
  BOOKING_CONTRACT: "Booking",
  SERVICE_OFFER: "Service",
  SERVICE_CONTRACT: "Service contract",
  RENTAL_CONTRACT: "Rental contract",
  MAINTENANCE_TICKET: "Maintenance request",
  SMALL_SERVICE: "Small Service",
};

export const TAX_INVOICE_ENTITY_FORM_OPTIONS: { value: TaxInvoiceEntityType; label: string }[] =
  TAX_INVOICE_ENTITY_TYPES.map((value) => ({
    value,
    label: TAX_INVOICE_ENTITY_TYPE_LABEL[value],
  }));

/**
 * Short label for tables and detail sidebar (list row may include booking reference for bookings).
 */
export function formatTaxInvoiceEntitySummary(
  entityType: string | null | undefined,
  entityId: number | null | undefined,
  opts?: {
    linkedBookingReference?: string | null;
    bookingId?: number | null;
  },
): string {
  if (!entityType || !isTaxInvoiceEntityType(entityType)) {
    if (opts?.bookingId != null && opts.bookingId > 0) {
      return opts.linkedBookingReference?.trim() || `Booking #${opts.bookingId}`;
    }
    return "—";
  }
  if (entityId == null || !Number.isFinite(entityId) || entityId <= 0) {
    return "—";
  }
  if (entityType === "CUSTOMER_BOOKING" || entityType === "BOOKING_CONTRACT") {
    return opts?.linkedBookingReference?.trim() || `Booking #${entityId}`;
  }
  if (entityType === "MAINTENANCE_TICKET") {
    return opts?.linkedBookingReference?.trim() || `Maintenance request #${entityId}`;
  }
  if (entityType === "SERVICE_CONTRACT") {
    return `Service contract #${entityId}`;
  }
  if (entityType === "RENTAL_CONTRACT") {
    return `Rental contract #${entityId}`;
  }
  if (entityType === "SMALL_SERVICE") {
    return `Small service #${entityId}`;
  }
  return `Service #${entityId}`;
}

/**
 * Reads `entityType`+`entityId` or legacy `bookingId` (→ CUSTOMER_BOOKING) from the create-invoice URL.
 */
export function parseTaxInvoiceSourceFromSearchParams(searchParams: URLSearchParams): {
  entityType: TaxInvoiceEntityType;
  entityId: number;
} | null {
  const etRaw = searchParams.get("entityType")?.trim();
  const eidRaw = searchParams.get("entityId")?.trim();
  const bidRaw = searchParams.get("bookingId")?.trim();

  if (isTaxInvoiceEntityType(etRaw) && eidRaw && /^\d+$/.test(eidRaw)) {
    const entityId = Number(eidRaw);
    if (entityId > 0) return { entityType: etRaw, entityId };
  }

  if (bidRaw && /^\d+$/.test(bidRaw)) {
    const entityId = Number(bidRaw);
    if (entityId > 0) return { entityType: "CUSTOMER_BOOKING", entityId };
  }

  return null;
}

export function taxInvoiceEntityBadgeClass(entityType: string | null | undefined): string {
  if (entityType === "SERVICE_OFFER") {
    return "bg-violet-50 text-violet-800 ring-1 ring-violet-200";
  }
  if (entityType === "SMALL_SERVICE") {
    return "bg-teal-50 text-teal-800 ring-1 ring-teal-200";
  }
  if (entityType === "SERVICE_CONTRACT") {
    return "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200";
  }
  if (entityType === "RENTAL_CONTRACT") {
    return "bg-amber-50 text-amber-950 ring-1 ring-amber-200";
  }
  if (entityType === "CUSTOMER_BOOKING" || entityType === "BOOKING_CONTRACT") {
    return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
  }
  if (entityType === "MAINTENANCE_TICKET") {
    return "bg-amber-50 text-amber-900 ring-1 ring-amber-200";
  }
  return "bg-stone-100 text-stone-700 ring-1 ring-stone-200";
}

/** Statuses that support edit in the tax-invoice wizard (draft editor). */
export function isTaxInvoiceEditableStatus(
  status: string | null | undefined,
  canEditPaid: boolean = false,
): boolean {
  const s = (status ?? "").trim().toUpperCase();
  if (s === "PAID") {
    return canEditPaid;
  }
  return s === "DRAFT" || s === "PENDING" || s === "ISSUED";
}

/** Admin may change tax invoice status from any current state (list + detail). */
export function canAdminChangeTaxInvoiceStatus(
  _status: string | null | undefined,
): boolean {
  return true;
}

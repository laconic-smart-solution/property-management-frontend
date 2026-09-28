/** Customer invoice list tabs — maps to `InvcTaxInvoiceEntityType` on the billing API. */
export type CustomerInvoiceListTab =
  | "all"
  | "bookings"
  | "rentals"
  | "services"
  | "maintenance";

export const CUSTOMER_INVOICE_LIST_TABS: ReadonlyArray<{
  value: CustomerInvoiceListTab;
  label: string;
  entityType?: string;
  emptyMessage: string;
}> = [
  {
    value: "all",
    label: "All",
    emptyMessage: "No invoices yet.",
  },
  {
    value: "bookings",
    label: "Bookings",
    entityType: "CUSTOMER_BOOKING",
    emptyMessage: "No booking invoices yet.",
  },
  {
    value: "rentals",
    label: "Rentals",
    entityType: "RENTAL_CONTRACT",
    emptyMessage: "No rental invoices yet.",
  },
  {
    value: "services",
    label: "Service agreements",
    entityType: "SERVICE_CONTRACT",
    emptyMessage: "No service agreement invoices yet.",
  },
  {
    value: "maintenance",
    label: "Maintenance",
    entityType: "MAINTENANCE_TICKET",
    emptyMessage: "No maintenance invoices yet.",
  },
];

export function parseCustomerInvoiceListTab(
  raw: string | null,
): CustomerInvoiceListTab {
  if (
    raw === "bookings" ||
    raw === "rentals" ||
    raw === "services" ||
    raw === "maintenance"
  ) {
    return raw;
  }
  return "all";
}

export function customerInvoiceListTabEntityType(
  tab: CustomerInvoiceListTab,
): string | undefined {
  return CUSTOMER_INVOICE_LIST_TABS.find((item) => item.value === tab)?.entityType;
}

export function customerInvoiceListTabEmptyMessage(tab: CustomerInvoiceListTab): string {
  return (
    CUSTOMER_INVOICE_LIST_TABS.find((item) => item.value === tab)?.emptyMessage ??
    "No invoices yet."
  );
}

/** Include `CUSTOMER_BOOKING` and `BOOKING_CONTRACT` rows when the bookings tab is active. */
export function invoiceMatchesBookingsTab(sourceEntityType?: string | null): boolean {
  const et = sourceEntityType?.trim().toUpperCase();
  return et === "CUSTOMER_BOOKING" || et === "BOOKING_CONTRACT";
}

/** Include legacy `SERVICE_OFFER` rows when the services tab is active (client-side on current page). */
export function invoiceMatchesServicesTab(sourceEntityType?: string | null): boolean {
  const et = sourceEntityType?.trim().toUpperCase();
  return et === "SERVICE_CONTRACT" || et === "SERVICE_OFFER";
}

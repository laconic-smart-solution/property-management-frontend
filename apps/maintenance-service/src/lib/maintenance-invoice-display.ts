export function maintenanceInvoiceStatusLabel(status: string | null | undefined): string {
  const s = String(status ?? "")
    .trim()
    .toUpperCase();
  switch (s) {
    case "PAID":
      return "Paid";
    case "ISSUED":
      return "Unpaid";
    case "OVERDUE":
      return "Overdue";
    case "PAYMENT_PENDING":
      return "Payment pending review";
    case "PENDING":
      return "Pending";
    case "DRAFT":
      return "Draft";
    case "CANCELLED":
      return "Cancelled";
    default:
      return s || "Unknown";
  }
}

export function maintenanceInvoiceStatusBadgeClass(
  status: string | null | undefined,
): string {
  const s = String(status ?? "")
    .trim()
    .toUpperCase();
  switch (s) {
    case "PAID":
      return "bg-emerald-50 text-emerald-950 ring-emerald-200";
    case "ISSUED":
      return "bg-amber-50 text-amber-950 ring-amber-200";
    case "OVERDUE":
      return "bg-red-50 text-red-950 ring-red-200";
    case "PAYMENT_PENDING":
      return "bg-orange-50 text-orange-950 ring-orange-200";
    default:
      return "bg-muted text-muted-foreground ring-border";
  }
}

export function isMaintenanceInvoicePaid(status: string | null | undefined): boolean {
  return String(status ?? "")
    .trim()
    .toUpperCase() === "PAID";
}

export function isMaintenanceInvoiceAwaitingPayment(
  status: string | null | undefined,
): boolean {
  const s = String(status ?? "")
    .trim()
    .toUpperCase();
  return s === "ISSUED" || s === "OVERDUE" || s === "PAYMENT_PENDING";
}

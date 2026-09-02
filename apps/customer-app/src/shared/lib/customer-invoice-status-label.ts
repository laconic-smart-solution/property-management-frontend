import type { CustomerInvoiceStatus } from "@customer-app/shared/types/customer-invoice.types";

export function customerInvoiceStatusLabel(
  status: string | CustomerInvoiceStatus | undefined,
): string {
  switch (status) {
    case "PAID":
      return "Paid";
    case "PENDING":
      return "Pending";
    case "RECORDED":
      return "Recorded";
    case "PAYMENT_PENDING":
      return "Payment pending";
    case "CANCELLED":
      return "Cancelled";
    case "REFUNDED":
      return "Refunded";
    case "OVERDUE":
      return "Overdue";
    case "ISSUED":
      return "Unpaid";
    case "FAILED":
      return "Failed";
    default:
      return (status ?? "—")
        .replace(/_/g, " ")
        .toLowerCase()
        .replace(/^./, (c) => c.toUpperCase());
  }
}

export function customerInvoiceStatusBadgeClass(status: string | undefined): string {
  switch (status) {
    case "PAID":
      return "bg-emerald-50 text-emerald-900 ring-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-800/60";
    case "RECORDED":
      return "bg-indigo-50 text-indigo-900 ring-indigo-200/80 dark:bg-indigo-950/40 dark:text-indigo-100 dark:ring-indigo-800/60";
    case "PENDING":
      return "bg-slate-50 text-slate-800 ring-slate-200/80 dark:bg-slate-950/40 dark:text-slate-100 dark:ring-slate-800/60";
    case "PAYMENT_PENDING":
      return "bg-sky-50 text-sky-900 ring-sky-200/80 dark:bg-sky-950/40 dark:text-sky-100 dark:ring-sky-800/60";
    case "OVERDUE":
      return "bg-red-50 text-red-900 ring-red-200/80 dark:bg-red-950/40 dark:text-red-100 dark:ring-red-800/60";
    case "CANCELLED":
    case "FAILED":
      return "bg-muted text-muted-foreground ring-border";
    default:
      return "bg-amber-50 text-amber-900 ring-amber-200/80 dark:bg-amber-950/40 dark:text-amber-100 dark:ring-amber-800/60";
  }
}

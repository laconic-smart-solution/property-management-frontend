import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Receipt,
  ExternalLink,
} from "lucide-react";
import { Button, cn, Skeleton, showToast } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";
import { useCustomerOrganization } from "@customer-app/shared/context/CustomerOrganizationContext";
import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import {
  useCheckoutMyInvoice,
  useCustomerInvoicesPage,
} from "@customer-app/shared/queries/customer-invoice.query";
import {
  isCustomerTaxInvoiceUnpaidForModifyCancel,
} from "@customer-app/shared/types/customer-invoice.types";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case "PAID":
      return "bg-emerald-50 text-emerald-900 ring-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-100 dark:ring-emerald-800/60";
    case "OVERDUE":
      return "bg-red-50 text-red-900 ring-red-200/80 dark:bg-red-950/40 dark:text-red-100 dark:ring-red-800/60";
    case "CANCELLED":
    case "FAILED":
      return "bg-muted text-muted-foreground ring-border";
    default:
      return "bg-amber-50 text-amber-900 ring-amber-200/80 dark:bg-amber-950/40 dark:text-amber-100 dark:ring-amber-800/60";
  }
}

function statusLabel(status: string): string {
  if (status === "ISSUED") return "Unpaid";
  return status.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
}

export function CustomerInvoiceListPage() {
  const { orgHref } = useCustomerOrganization();
  const [page, setPage] = useState(1);
  const [entityFilter, setEntityFilter] = useState<
    undefined | "MAINTENANCE_TICKET"
  >();
  const pageSize = 20;

  const listQuery = useCustomerInvoicesPage({
    pageNumber: page,
    pageSize,
    entityTypeFilter: entityFilter,
  });

  const checkoutMutation = useCheckoutMyInvoice();

  const rows = listQuery.data?.data ?? [];
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);

  async function payNow(inv: CustomerTaxInvoiceListItem) {
    try {
      const checkout = await checkoutMutation.mutateAsync({
        invoiceId: inv.id,
      });
      if (checkout.redirectUrl?.trim()) {
        window.open(checkout.redirectUrl, "_blank");
        showToast.success({ title: "Redirecting to payment" });
      } else {
        showToast.error({
          title: "Payment link not ready",
          description:
            "We could not open the payment page. Try again shortly or contact support.",
        });
      }
    } catch (e: unknown) {
      showToast.error({
        title: "Could not start payment",
        description: extractApiErrorMessage(e),
      });
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Billing</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Receipt className="size-7 text-primary" />
            Invoices
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Tax invoices for your bookings and maintenance. Pay online when unpaid.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-2">
        <Button
          type="button"
          size="sm"
          variant={entityFilter === undefined ? "default" : "ghost"}
          onClick={() => {
            setEntityFilter(undefined);
            setPage(1);
          }}
        >
          All
        </Button>
        <Button
          type="button"
          size="sm"
          variant={entityFilter === "MAINTENANCE_TICKET" ? "default" : "ghost"}
          onClick={() => {
            setEntityFilter("MAINTENANCE_TICKET");
            setPage(1);
          }}
        >
          Maintenance
        </Button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {listQuery.isPending ? (
          <div className="space-y-2 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : listQuery.isError ? (
          <p className="p-6 text-sm text-destructive">
            {(listQuery.error as Error)?.message ?? "Could not load invoices"}
          </p>
        ) : rows.length === 0 ? (
          <p className="p-8 text-center text-sm text-muted-foreground">
            No invoices yet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((row) => (
              <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <div className="min-w-0 flex-1">
                  <Link
                    to={orgHref(`invoices/${row.id}`)}
                    className="font-medium text-foreground underline-offset-2 hover:underline"
                  >
                    {row.invoiceNumber || `Invoice #${row.id}`}
                  </Link>
                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span>
                      {row.documentDate
                        ? new Date(row.documentDate).toLocaleDateString()
                        : "—"}
                    </span>
                    {row.bookingReference ? (
                      <span>Ref · {row.bookingReference}</span>
                    ) : null}
                    {row.sourceEntityType ? (
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wide">
                        {row.sourceEntityType.replace(/_/g, " ")}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset",
                      statusBadgeClass(row.status),
                    )}
                  >
                    {statusLabel(row.status)}
                  </span>
                  <span className="tabular-nums text-sm font-semibold">
                    {formatBaht(row.amount)} {row.currencyCode}
                  </span>
                  {isCustomerTaxInvoiceUnpaidForModifyCancel(row.status) ? (
                    <Button
                      type="button"
                      size="sm"
                      className="gap-1.5"
                      disabled={checkoutMutation.isPending}
                      onClick={() => void payNow(row)}
                    >
                      <ExternalLink className="size-3.5" />
                      Pay now
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1 || listQuery.isFetching}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages}
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= totalPages || listQuery.isFetching}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      ) : null}
    </div>
  );
}

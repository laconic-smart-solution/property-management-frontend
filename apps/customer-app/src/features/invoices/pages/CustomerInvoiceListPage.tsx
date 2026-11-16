import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useSearchParams } from "react-router-dom";
import { Receipt, ExternalLink, Upload } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, cn, Skeleton, showToast, Tabs, TabsList, TabsTrigger } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";

import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import { CustomerManualPaymentDialog } from "@customer-app/features/invoices/components/CustomerManualPaymentDialog";
import { useInvoiceListEnrichment } from "@customer-app/features/invoices/hooks/use-invoice-list-enrichment";
import { invoiceDisplayLabel } from "@customer-app/features/invoices/lib/invoice-list-labels";
import {
  CUSTOMER_INVOICE_LIST_TABS,
  customerInvoiceListTabEmptyMessage,
  customerInvoiceListTabEntityType,
  invoiceMatchesServicesTab,
  parseCustomerInvoiceListTab,
  type CustomerInvoiceListTab,
} from "@customer-app/features/invoices/lib/invoice-list-tabs";
import {
  useCheckoutMyInvoice,
  useCustomerInvoicesPage,
} from "@customer-app/shared/queries/customer-invoice.query";
import { customerKeys } from "@customer-app/shared/queries/customer.query-keys";
import {
  customerInvoiceStatusBadgeClass,
  customerInvoiceStatusLabel,
} from "@customer-app/shared/lib/customer-invoice-status-label";
import { isCustomerTaxInvoiceUnpaidForModifyCancel } from "@customer-app/shared/types/customer-invoice.types";
import {
  openPayniCheckoutWindow,
  watchPayniInvoicePaid,
} from "@customer-app/shared/utils/payni-checkout";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

export function CustomerInvoiceListPage() {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseCustomerInvoiceListTab(searchParams.get("tab"));
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const entityTypeFilter = customerInvoiceListTabEntityType(activeTab);

  const listQuery = useCustomerInvoicesPage({
    pageNumber: page,
    pageSize,
    entityTypeFilter,
  });

  const checkoutMutation = useCheckoutMyInvoice();
  const [manualPayInvoice, setManualPayInvoice] =
    useState<CustomerTaxInvoiceListItem | null>(null);

  const rawRows = listQuery.data?.data ?? [];
  const rows = useMemo(() => {
    if (activeTab !== "services") return rawRows;
    return rawRows.filter((row) => invoiceMatchesServicesTab(row.sourceEntityType));
  }, [activeTab, rawRows]);
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);
  const { labelsForRow } = useInvoiceListEnrichment(rows);

  const unpaidOnPage = rows.filter((row) =>
    isCustomerTaxInvoiceUnpaidForModifyCancel(row.status),
  ).length;

  const setTab = (tab: CustomerInvoiceListTab) => {
    setPage(1);
    setSearchParams(tab === "all" ? {} : { tab }, { replace: true });
  };

  async function payNow(inv: CustomerTaxInvoiceListItem) {
    try {
      const checkout = await checkoutMutation.mutateAsync({
        invoiceId: inv.id,
      });
      if (checkout.redirectUrl?.trim()) {
        const popup = openPayniCheckoutWindow(checkout.redirectUrl);
        showToast.success({ title: "Complete payment in the Payni window" });
        watchPayniInvoicePaid({
          invoiceId: inv.id,
          popup,
          onPaid: () => {
            showToast.success({ title: "Payment received" });
            void qc.invalidateQueries({ queryKey: customerKeys.all });
          },
        });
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
    <div className="w-full space-y-6 pb-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Billing
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Invoices
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Tax invoices for bookings, rentals, service agreements, and maintenance.
          </p>
        </div>
        {unpaidOnPage > 0 ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-100">
            <span className="size-2 rounded-full bg-amber-500" aria-hidden />
            {unpaidOnPage} awaiting payment
          </div>
        ) : null}
      </header>

      <Tabs
        value={activeTab}
        onValueChange={(value) => setTab(parseCustomerInvoiceListTab(value))}
        className="space-y-4"
      >
        <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <TabsList className="inline-flex h-auto gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
            {CUSTOMER_INVOICE_LIST_TABS.map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <div className="space-y-4">
          <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
            {listQuery.isPending ? (
              <div className="space-y-3 p-4 sm:p-5">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : listQuery.isError ? (
              <p className="p-6 text-sm text-destructive">
                {(listQuery.error as Error)?.message ?? "Could not load invoices"}
              </p>
            ) : rows.length === 0 ? (
              <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Receipt className="size-5" aria-hidden />
                </span>
                <p className="text-sm text-muted-foreground">
                  {customerInvoiceListTabEmptyMessage(activeTab)}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {rows.map((row) => {
                  const labels = labelsForRow(row);
                  const unpaid = isCustomerTaxInvoiceUnpaidForModifyCancel(row.status);
                  return (
                    <li
                      key={row.id}
                      className="flex flex-col gap-4 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {labels.categoryLabel}
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ring-inset",
                              customerInvoiceStatusBadgeClass(row.status),
                            )}
                          >
                            {customerInvoiceStatusLabel(row.status)}
                          </span>
                        </div>
                        <Link
                          to={appHref(`invoices/${row.id}`)}
                          className="block truncate text-base font-semibold text-foreground hover:text-primary"
                        >
                          {labels.title}
                        </Link>
                        <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            {row.documentDate
                              ? new Date(row.documentDate).toLocaleDateString(undefined, {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })
                              : "—"}
                          </span>
                          {labels.subtitle ? <span>{labels.subtitle}</span> : null}
                          {labels.documentRef ? (
                            <span className="font-mono text-[11px] text-muted-foreground/80">
                              {labels.documentRef}
                            </span>
                          ) : null}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:justify-end">
                        <p className="text-right">
                          <span className="block text-lg font-bold tabular-nums text-foreground">
                            {formatBaht(row.amount)}
                          </span>
                          <span className="block text-[11px] font-medium text-muted-foreground">
                            {row.currencyCode}
                          </span>
                        </p>
                        {unpaid ? (
                          <div className="flex items-center gap-2">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="gap-1.5"
                              disabled={checkoutMutation.isPending}
                              onClick={() => setManualPayInvoice(row)}
                            >
                              <Upload className="size-3.5" aria-hidden />
                              Manual pay
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              className="gap-1.5 text-white"
                              disabled={checkoutMutation.isPending}
                              onClick={() => void payNow(row)}
                            >
                              <ExternalLink className="size-3.5" aria-hidden />
                              Pay now
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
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
      </Tabs>

      <CustomerManualPaymentDialog
        open={manualPayInvoice != null}
        onOpenChange={(open) => {
          if (!open) setManualPayInvoice(null);
        }}
        invoiceId={manualPayInvoice?.id ?? null}
        invoiceLabel={
          manualPayInvoice
            ? invoiceDisplayLabel(labelsForRow(manualPayInvoice))
            : undefined
        }
        onSuccess={() => setManualPayInvoice(null)}
      />
    </div>
  );
}

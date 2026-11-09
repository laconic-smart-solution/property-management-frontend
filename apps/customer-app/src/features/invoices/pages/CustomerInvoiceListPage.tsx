import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { useSearchParams } from "react-router-dom";
import {
  Receipt,
  ExternalLink,
  Upload,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button, cn, Skeleton, showToast, Tabs, TabsList, TabsTrigger } from "@repo/ui";
import { extractApiErrorMessage } from "@repo/booking-reservation";

import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import { CustomerManualPaymentDialog } from "@customer-app/features/invoices/components/CustomerManualPaymentDialog";
import { CustomerInvoiceListItemPrimary } from "@customer-app/features/invoices/components/CustomerInvoiceListItemPrimary";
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
import {
  isCustomerTaxInvoiceUnpaidForModifyCancel,
} from "@customer-app/shared/types/customer-invoice.types";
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
            void qc.invalidateQueries({ queryKey: customerKeys.invoices.all() });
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">Billing</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Receipt className="size-7 text-primary" />
            Invoices
          </h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Tax invoices for bookings, rentals, service agreements, and maintenance.
          </p>
        </div>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(value) => setTab(parseCustomerInvoiceListTab(value))}
        className="space-y-4"
      >
        <TabsList className="flex h-auto w-full max-w-3xl flex-wrap gap-1 rounded-xl bg-muted/50 p-1">
          {CUSTOMER_INVOICE_LIST_TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="flex-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm sm:flex-none data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="space-y-4">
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
            {customerInvoiceListTabEmptyMessage(activeTab)}
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((row) => {
              const labels = labelsForRow(row);
              return (
              <li key={row.id} className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <CustomerInvoiceListItemPrimary
                  row={row}
                  labels={labels}
                  detailHref={appHref(`invoices/${row.id}`)}
                />
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset",
                      customerInvoiceStatusBadgeClass(row.status),
                    )}
                  >
                    {customerInvoiceStatusLabel(row.status)}
                  </span>
                  <span className="tabular-nums text-sm font-semibold">
                    {formatBaht(row.amount)} {row.currencyCode}
                  </span>
                  {isCustomerTaxInvoiceUnpaidForModifyCancel(row.status) ? (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="gap-1.5"
                        disabled={checkoutMutation.isPending}
                        onClick={() => setManualPayInvoice(row)}
                      >
                        <Upload className="size-3.5" />
                        Manual pay
                      </Button>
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
                    </>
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

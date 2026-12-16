import { useMemo, useState } from "react";
import { appHref } from "@customer-app/shared/lib/app-href";
import { Link, useSearchParams } from "react-router-dom";
import {
  CalendarDays,
  ExternalLink,
  FileText,
  Home,
  Receipt,
  Upload,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { Button, cn, Skeleton, Tabs, TabsList, TabsTrigger } from "@repo/ui";

import type { CustomerTaxInvoiceListItem } from "@customer-app/shared/services/customer-invoice.service";
import { CustomerManualPaymentDialog } from "@customer-app/features/invoices/components/CustomerManualPaymentDialog";
import { PayniPopupBlockedNotice } from "@customer-app/features/invoices/components/PayniPopupBlockedNotice";
import { useInvoiceListEnrichment } from "@customer-app/features/invoices/hooks/use-invoice-list-enrichment";
import { usePayniInvoicePayment } from "@customer-app/features/invoices/hooks/use-payni-invoice-payment";
import { invoiceDisplayLabel } from "@customer-app/features/invoices/lib/invoice-list-labels";
import {
  CUSTOMER_INVOICE_LIST_TABS,
  customerInvoiceListTabEmptyMessage,
  customerInvoiceListTabEntityType,
  invoiceMatchesServicesTab,
  parseCustomerInvoiceListTab,
  type CustomerInvoiceListTab,
} from "@customer-app/features/invoices/lib/invoice-list-tabs";
import { useCustomerInvoicesPage } from "@customer-app/shared/queries/customer-invoice.query";
import {
  customerInvoiceStatusBadgeClass,
  customerInvoiceStatusLabel,
} from "@customer-app/shared/lib/customer-invoice-status-label";
import {
  isCustomerTaxInvoicePaid,
  isCustomerTaxInvoiceUnpaidForModifyCancel,
} from "@customer-app/shared/types/customer-invoice.types";

type StatusFilter = "all" | "unpaid" | "paid";

function formatBaht(amount: number): string {
  return amount.toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

function categoryIcon(category: string): LucideIcon {
  switch (category) {
    case "Booking":
      return CalendarDays;
    case "Rental":
      return Home;
    case "Service agreement":
      return FileText;
    case "Maintenance":
      return Wrench;
    default:
      return Receipt;
  }
}

export function CustomerInvoiceListPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseCustomerInvoiceListTab(searchParams.get("tab"));
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const pageSize = 20;

  const entityTypeFilter = customerInvoiceListTabEntityType(activeTab);

  const listQuery = useCustomerInvoicesPage({
    pageNumber: page,
    pageSize,
    entityTypeFilter,
  });

  const payni = usePayniInvoicePayment();
  const [manualPayInvoice, setManualPayInvoice] =
    useState<CustomerTaxInvoiceListItem | null>(null);

  const rawRows = listQuery.data?.data ?? [];
  const tabRows = useMemo(() => {
    if (activeTab !== "services") return rawRows;
    return rawRows.filter((row) => invoiceMatchesServicesTab(row.sourceEntityType));
  }, [activeTab, rawRows]);
  const totalPages = Math.max(1, listQuery.data?.totalPages ?? 1);
  const { labelsForRow } = useInvoiceListEnrichment(tabRows);

  const unpaidRows = useMemo(
    () => tabRows.filter((r) => isCustomerTaxInvoiceUnpaidForModifyCancel(r.status)),
    [tabRows],
  );
  const paidCount = useMemo(
    () => tabRows.filter((r) => isCustomerTaxInvoicePaid(r.status)).length,
    [tabRows],
  );
  const overdueCount = unpaidRows.filter((r) => r.status === "OVERDUE").length;
  const dueTotal = unpaidRows.reduce((sum, r) => sum + (r.amount || 0), 0);

  const rows = useMemo(() => {
    if (statusFilter === "unpaid") return unpaidRows;
    if (statusFilter === "paid") {
      return tabRows.filter((r) => isCustomerTaxInvoicePaid(r.status));
    }
    return tabRows;
  }, [statusFilter, tabRows, unpaidRows]);

  const setTab = (tab: CustomerInvoiceListTab) => {
    setPage(1);
    setStatusFilter("all");
    setSearchParams(tab === "all" ? {} : { tab }, { replace: true });
  };

  const filterChips: Array<{ value: StatusFilter; label: string; count: number }> = [
    { value: "all", label: "All", count: tabRows.length },
    { value: "unpaid", label: "Unpaid", count: unpaidRows.length },
    { value: "paid", label: "Paid", count: paidCount },
  ];

  return (
    <div className="w-full space-y-5 pb-10">
      <header>
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Billing
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          Invoices
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pay unpaid invoices and review tax invoices for bookings, rentals, service
          agreements, and maintenance.
        </p>
      </header>

      {unpaidRows.length > 0 ? (
        <section
          aria-label="Amount due"
          className="flex flex-col gap-3 rounded-2xl border border-brass/35 bg-brass-soft p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
        >
          <div>
            <p className="text-xs font-semibold tracking-wide text-brass-ink uppercase">
              Awaiting payment
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
              ฿{formatBaht(dueTotal)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {unpaidRows.length} unpaid invoice{unpaidRows.length === 1 ? "" : "s"}
              {overdueCount > 0 ? ` · ${overdueCount} overdue` : ""}
            </p>
          </div>
          {statusFilter !== "unpaid" ? (
            <Button
              type="button"
              variant="outline"
              className="bg-card"
              onClick={() => setStatusFilter("unpaid")}
            >
              Show unpaid only
            </Button>
          ) : null}
        </section>
      ) : null}

      {payni.fallbackUrl ? (
        <PayniPopupBlockedNotice url={payni.fallbackUrl} onDismiss={payni.dismissFallback} />
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={(value) => setTab(parseCustomerInvoiceListTab(value))}
        className="space-y-4"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0">
            <TabsList className="inline-flex h-auto gap-1 rounded-full border border-border bg-card p-1 shadow-sm">
              {CUSTOMER_INVOICE_LIST_TABS.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="rounded-full px-4 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm"
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by payment status">
            {filterChips.map((chip) => (
              <button
                key={chip.value}
                type="button"
                aria-pressed={statusFilter === chip.value}
                onClick={() => setStatusFilter(chip.value)}
                className={cn(
                  "rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  statusFilter === chip.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {chip.label}
                <span className="ml-1.5 tabular-nums opacity-80">{chip.count}</span>
              </button>
            ))}
          </div>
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
                  {tabRows.length === 0
                    ? customerInvoiceListTabEmptyMessage(activeTab)
                    : statusFilter === "unpaid"
                      ? "You're all paid up on this page."
                      : "No paid invoices on this page yet."}
                </p>
                {tabRows.length > 0 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setStatusFilter("all")}
                  >
                    Show all
                  </Button>
                ) : null}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {rows.map((row) => {
                  const labels = labelsForRow(row);
                  const unpaid = isCustomerTaxInvoiceUnpaidForModifyCancel(row.status);
                  const paid = isCustomerTaxInvoicePaid(row.status);
                  const overdue = row.status === "OVERDUE";
                  const Icon = categoryIcon(labels.categoryLabel);
                  return (
                    <li
                      key={row.id}
                      className="relative flex flex-col gap-4 p-4 transition-colors hover:bg-muted/30 sm:flex-row sm:items-center sm:gap-5 sm:px-5"
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "absolute inset-y-0 left-0 w-1",
                          overdue ? "bg-destructive" : unpaid ? "bg-brass" : "bg-transparent",
                        )}
                      />
                      <span className="hidden size-10 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground sm:flex">
                        <Icon className="size-5" aria-hidden />
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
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
                              {paid ? "Tax invoice no. " : "Invoice no. "}
                              {labels.documentRef}
                            </span>
                          ) : null}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
                        <p className="text-right">
                          <span className="block text-lg font-bold tabular-nums text-foreground">
                            ฿{formatBaht(row.amount)}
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
                              disabled={payni.isPending}
                              onClick={() => setManualPayInvoice(row)}
                            >
                              <Upload className="size-3.5" aria-hidden />
                              Manual pay
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              className="gap-1.5"
                              disabled={payni.isPending}
                              onClick={() => void payni.pay(row.id)}
                            >
                              <ExternalLink className="size-3.5" aria-hidden />
                              Pay now
                            </Button>
                          </div>
                        ) : (
                          <Button asChild size="sm" variant="outline">
                            <Link to={appHref(`invoices/${row.id}`)}>View</Link>
                          </Button>
                        )}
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

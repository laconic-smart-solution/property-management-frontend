import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  EmptyState,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  showToast,
  cn,
} from "@repo/ui";
import {
  Eye,
  FilePlus2,
  FileText,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { ConfirmAlertDialog } from "@tenant-management/components/ConfirmAlertDialog";
import {
  lilyBillingTaxInvoicesService,
  type TaxInvoiceListItem,
  type TaxInvoiceSummary,
  type TaxInvoiceStatusValue,
  type TaxInvoiceEntityType,
  TAX_INVOICE_STATUS_OPTIONS,
  TAX_INVOICE_STATUS_DESCRIPTIONS,
  TAX_INVOICE_ENTITY_FORM_OPTIONS,
  TAX_INVOICE_ENTITY_TYPE_LABEL,
  taxInvoiceEntityBadgeClass,
  statusBadgeClass,
  dueStateBadgeClass,
  formatMoneyThb,
  formatDocumentDate,
  formatTaxInvoiceEntitySummary,
  isTaxInvoiceEntityType,
} from "@tenant-management/shared/services/lily-billing-tax-invoices.service";

type Props = {
  customerUserId: number | null | undefined;
  customerName?: string;
};

function invoiceSummaryCardCls(active: boolean) {
  return cn(
    "w-full rounded-xl px-5 py-4 text-left transition-all",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
    "border hover:shadow-md",
    active && "ring-2 ring-[#E7AE59] ring-offset-1",
  );
}

function resolveLinkedEntityTo(row: TaxInvoiceListItem): string | null {
  const entityType = row.entityType;
  const entityId = row.entityId ?? null;
  const bookingId = row.bookingId ?? null;

  if (entityType === "CUSTOMER_BOOKING" || entityType === "BOOKING_CONTRACT") {
    const id = entityId ?? bookingId;
    return id != null && id > 0 ? `/bookings/customer-bookings/${id}` : null;
  }
  if (entityType === "SERVICE_OFFER") {
    return entityId != null && entityId > 0
      ? `/service-offer/${entityId}`
      : null;
  }
  if (entityType === "SERVICE_CONTRACT") {
    return entityId != null && entityId > 0
      ? `/contracts/service-agreements/${entityId}`
      : null;
  }
  if (entityType === "RENTAL_CONTRACT") {
    return entityId != null && entityId > 0
      ? `/rental-service/contracts/${entityId}`
      : null;
  }
  if (bookingId != null && bookingId > 0) {
    return `/bookings/customer-bookings/${bookingId}`;
  }
  if (row.linkedBookingId && Number(row.linkedBookingId) > 0) {
    return `/bookings/customer-bookings/${row.linkedBookingId}`;
  }
  return null;
}

export function CustomerInvoicesTabPanel({ customerUserId, customerName }: Props) {
  const navigate = useNavigate();
  const [rows, setRows] = useState<TaxInvoiceListItem[]>([]);
  const [summary, setSummary] = useState<TaxInvoiceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [statusModalRow, setStatusModalRow] = useState<TaxInvoiceListItem | null>(null);
  const [statusModalValue, setStatusModalValue] = useState<TaxInvoiceStatusValue>("PENDING");
  const [sourceFilter, setSourceFilter] = useState<"all" | TaxInvoiceEntityType>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | TaxInvoiceStatusValue>("all");
  const [dueQuickFilter, setDueQuickFilter] = useState<"DUE_SOON" | "OVERDUE" | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [dueDateFrom, setDueDateFrom] = useState("");
  const [dueDateTo, setDueDateTo] = useState("");
  const [deleteAutoOpen, setDeleteAutoOpen] = useState(false);
  const [deleteAutoPending, setDeleteAutoPending] = useState(false);
  /** Lily receipt id per tax invoice id (`null` = none). Filled after `/receipts/by-invoice/{id}` checks. */
  const [receiptIdByInvoiceId, setReceiptIdByInvoiceId] = useState<
    Record<number, number | null>
  >({});
  const [receiptTaxInvoiceNumberByInvoiceId, setReceiptTaxInvoiceNumberByInvoiceId] =
    useState<Record<number, string | null>>({});
  const [receiptFilter, setReceiptFilter] = useState<
    "all" | "not_generated" | "generated"
  >("all");

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim());
    }, 350);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  useEffect(() => {
    if (rows.length === 0) {
      setReceiptIdByInvoiceId({});
      setReceiptTaxInvoiceNumberByInvoiceId({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const settled = await Promise.allSettled(
        rows.map(async (row) => {
          const r = await lilyBillingTaxInvoicesService.getReceiptByInvoiceId(row.id);
          const rid = r?.receiptId ?? r?.id ?? null;
          const taxInvoiceNum =
            r?.document?.taxInvoiceNumber?.trim() ||
            r?.taxInvoiceNumber?.trim() ||
            null;
          return [
            row.id,
            rid != null && Number.isFinite(Number(rid)) && Number(rid) > 0
              ? Number(rid)
              : null,
            taxInvoiceNum,
          ] as const;
        }),
      );
      if (cancelled) return;
      const nextIds: Record<number, number | null> = {};
      const nextNumbers: Record<number, string | null> = {};
      for (const s of settled) {
        if (s.status === "fulfilled") {
          const [id, rid, taxInvoiceNum] = s.value;
          nextIds[id] = rid;
          nextNumbers[id] = taxInvoiceNum;
        }
      }
      setReceiptIdByInvoiceId(nextIds);
      setReceiptTaxInvoiceNumberByInvoiceId(nextNumbers);
    })();
    return () => {
      cancelled = true;
    };
  }, [rows]);

  const listScopeFilter = useMemo(() => {
    const f: {
      customerUserId?: number;
      entityType?: TaxInvoiceEntityType;
      search?: string;
      dueDateFrom?: string;
      dueDateTo?: string;
    } = {};
    if (customerUserId != null && customerUserId > 0) {
      f.customerUserId = customerUserId;
    }
    if (sourceFilter !== "all") {
      f.entityType = sourceFilter;
    }
    if (debouncedSearchQuery) {
      f.search = debouncedSearchQuery;
    }
    if (dueDateFrom) {
      f.dueDateFrom = dueDateFrom;
    }
    if (dueDateTo) {
      f.dueDateTo = dueDateTo;
    }
    return f;
  }, [customerUserId, sourceFilter, debouncedSearchQuery, dueDateFrom, dueDateTo]);

  const loadInvoices = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      if (customerUserId == null || customerUserId <= 0) {
        setLoading(false);
        return;
      }
      const { silent = false } = opts;
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      try {
        const [{ data, meta }, summaryData] = await Promise.all([
          lilyBillingTaxInvoicesService.page({
            pageNumber: page,
            pageSize,
            sortBy: "documentDate",
            sortOrder: "DESC",
            filter: {
              ...listScopeFilter,
              ...(statusFilter !== "all" ? { status: statusFilter } : {}),
              ...(dueQuickFilter ? { dueState: dueQuickFilter } : {}),
            },
          }),
          lilyBillingTaxInvoicesService.summary({ filter: listScopeFilter }),
        ]);
        setRows(data);
        setSummary(summaryData);
        setTotalPages(Math.max(1, Number(meta?.totalPages ?? 1)));
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load tax invoices");
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [customerUserId, page, pageSize, listScopeFilter, statusFilter, dueQuickFilter],
  );

  useEffect(() => {
    void loadInvoices();
  }, [loadInvoices]);

  const displayedRows = useMemo(() => {
    if (receiptFilter === "all") return rows;
    return rows.filter((row) => {
      const rid = receiptIdByInvoiceId[row.id];
      const hasReceipt = rid != null && rid > 0;
      if (receiptFilter === "not_generated") {
        if (!Object.hasOwn(receiptIdByInvoiceId, row.id)) return true;
        return !hasReceipt;
      }
      if (receiptFilter === "generated") {
        return hasReceipt;
      }
      return true;
    });
  }, [rows, receiptFilter, receiptIdByInvoiceId]);

  function openStatusModal(row: TaxInvoiceListItem) {
    setStatusModalRow(row);
    const cur = (row.status ?? "PENDING").toUpperCase() as TaxInvoiceStatusValue;
    setStatusModalValue(TAX_INVOICE_STATUS_OPTIONS.includes(cur) ? cur : "PENDING");
  }

  async function submitStatusFromModal() {
    if (statusModalRow == null) return;
    setSavingId(statusModalRow.id);
    try {
      await lilyBillingTaxInvoicesService.patchStatus(statusModalRow.id, statusModalValue);
      showToast.success({
        title: "Status updated",
        description: `Invoice status changed to ${statusModalValue}.`,
      });
      setStatusModalRow(null);
      await loadInvoices({ silent: true });
    } catch (e: unknown) {
      showToast.error({
        title: "Could not update status",
        description: e instanceof Error ? e.message : "Unknown error",
      });
    } finally {
      setSavingId(null);
    }
  }

  async function handleDeleteAutoInvoices() {
    setDeleteAutoPending(true);
    try {
      const res = await lilyBillingTaxInvoicesService.deleteAutoPrefixed();
      showToast.success({
        title: "Auto invoices deleted",
        description: `Deleted ${res.deletedCount} AUTO invoice(s).`,
      });
      setDeleteAutoOpen(false);
      await loadInvoices();
    } catch (e: unknown) {
      showToast.error({
        title: "Delete failed",
        description: e instanceof Error ? e.message : "Could not delete AUTO invoices",
      });
    } finally {
      setDeleteAutoPending(false);
    }
  }

  if (customerUserId == null || customerUserId <= 0) {
    return (
      <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
        <EmptyState
          icon={Receipt}
          title="Invoices need a Lily user id"
          description="Link this member to a Lily user (profile shows “Lily user id”) so invoices can be listed and created."
        />
      </div>
    );
  }

  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">Tax invoices</h2>
          <p className="text-sm text-muted-foreground">
            Tax invoices linked to {customerName?.trim() ? customerName.trim() : "this user"}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10"
            onClick={() => setDeleteAutoOpen(true)}
          >
            <Trash2 className="size-3.5" aria-hidden />
            Delete AUTO invoices
          </Button>
          <Button size="sm" className="gap-1.5" asChild>
            <Link to={`/billing/tax-invoice/new?customerUserId=${customerUserId}`}>
              <Plus className="size-3.5" aria-hidden />
              Create invoice
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <button
          type="button"
          className={cn(
            invoiceSummaryCardCls(statusFilter === "all" && !dueQuickFilter),
            "border-slate-200 bg-slate-50/50",
          )}
          onClick={() => {
            setDueQuickFilter(null);
            setStatusFilter("all");
            setPage(1);
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-slate-500" />
            <p className="text-xs font-medium text-slate-700">Total</p>
          </div>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950">
            {formatMoneyThb(summary?.totalAmount)}
          </p>
          <p className="mt-0.5 text-xs text-slate-700/80">
            {summary?.totalInvoices ?? 0} {summary?.totalInvoices === 1 ? "invoice" : "invoices"}
          </p>
        </button>
        <button
          type="button"
          className={cn(
            invoiceSummaryCardCls(statusFilter === "ISSUED" && !dueQuickFilter),
            "border-sky-200 bg-sky-50/50",
          )}
          onClick={() => {
            setDueQuickFilter(null);
            setStatusFilter(statusFilter === "ISSUED" ? "all" : "ISSUED");
            setPage(1);
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-sky-500" />
            <p className="text-xs font-medium text-sky-700">Unpaid</p>
          </div>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-sky-950">
            {formatMoneyThb(summary?.issuedAmount)}
          </p>
          <p className="mt-0.5 text-xs text-sky-700/80">
            {summary?.issued ?? 0} {summary?.issued === 1 ? "invoice" : "invoices"}
          </p>
        </button>

        <button
          type="button"
          className={cn(
            invoiceSummaryCardCls(statusFilter === "PAID" && !dueQuickFilter),
            "border-emerald-200 bg-emerald-50/50",
          )}
          onClick={() => {
            setDueQuickFilter(null);
            setStatusFilter(statusFilter === "PAID" ? "all" : "PAID");
            setPage(1);
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-emerald-500" />
            <p className="text-xs font-medium text-emerald-700">Paid</p>
          </div>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-emerald-950">
            {formatMoneyThb(summary?.paidAmount ?? summary?.revenue)}
          </p>
          <p className="mt-0.5 text-xs text-emerald-700/80">
            {summary?.paid ?? 0} {summary?.paid === 1 ? "invoice" : "invoices"}
          </p>
        </button>

        <button
          type="button"
          className={cn(
            invoiceSummaryCardCls(dueQuickFilter === "DUE_SOON"),
            "border-amber-200 bg-amber-50/50",
          )}
          onClick={() => {
            setStatusFilter("all");
            setDueQuickFilter(dueQuickFilter === "DUE_SOON" ? null : "DUE_SOON");
            setPage(1);
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-amber-500" />
            <p className="text-xs font-medium text-amber-700">Due soon</p>
          </div>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-amber-950">
            {formatMoneyThb(summary?.dueSoonAmount)}
          </p>
          <p className="mt-0.5 text-xs text-amber-700/80">
            {summary?.dueSoon ?? 0} {summary?.dueSoon === 1 ? "invoice" : "invoices"}
          </p>
        </button>

        <button
          type="button"
          className={cn(
            invoiceSummaryCardCls(dueQuickFilter === "OVERDUE"),
            "border-rose-200 bg-rose-50/50",
          )}
          onClick={() => {
            setStatusFilter("all");
            setDueQuickFilter(dueQuickFilter === "OVERDUE" ? null : "OVERDUE");
            setPage(1);
          }}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-rose-500" />
            <p className="text-xs font-medium text-rose-700">Overdue</p>
          </div>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-rose-950">
            {formatMoneyThb(summary?.overdueAmount)}
          </p>
          <p className="mt-0.5 text-xs text-rose-700/80">
            {summary?.overdue ?? 0} {summary?.overdue === 1 ? "invoice" : "invoices"}
          </p>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
          <Input
            className="h-9 min-w-[200px] flex-1 bg-white"
            placeholder="Search invoice # or customer..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            aria-label="Search by tax invoice number or customer name"
          />
          <div className="flex items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1 shadow-sm">
            <span className="text-xs font-medium text-stone-500 whitespace-nowrap">Due:</span>
            <input
              type="date"
              className="h-7 w-[130px] border-0 bg-transparent text-xs text-stone-800 focus:outline-none"
              value={dueDateFrom}
              onChange={(e) => {
                setDueQuickFilter(null);
                setDueDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Due date from"
            />
            <span className="text-xs text-stone-400">–</span>
            <input
              type="date"
              className="h-7 w-[130px] border-0 bg-transparent text-xs text-stone-800 focus:outline-none"
              value={dueDateTo}
              onChange={(e) => {
                setDueQuickFilter(null);
                setDueDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="Due date to"
            />
            {dueDateFrom || dueDateTo ? (
              <button
                type="button"
                className="ml-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-stone-500 hover:bg-stone-100 hover:text-stone-800"
                onClick={() => {
                  setDueDateFrom("");
                  setDueDateTo("");
                  setPage(1);
                }}
              >
                Clear
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-stone-500 whitespace-nowrap">Source:</span>
            <select
              className="h-9 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 shadow-sm focus:border-primary focus:outline-none"
              value={sourceFilter}
              onChange={(e) => {
                setDueQuickFilter(null);
                setSourceFilter(e.target.value as "all" | TaxInvoiceEntityType);
                setPage(1);
              }}
              aria-label="Filter by invoice source"
            >
              <option value="all">All sources</option>
              {TAX_INVOICE_ENTITY_FORM_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-stone-500 whitespace-nowrap">Status:</span>
            <select
              className="h-9 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 shadow-sm focus:border-primary focus:outline-none"
              value={statusFilter}
              onChange={(e) => {
                setDueQuickFilter(null);
                setStatusFilter(e.target.value as "all" | TaxInvoiceStatusValue);
                setPage(1);
              }}
              aria-label="Filter by invoice status"
            >
              <option value="all">All statuses</option>
              {TAX_INVOICE_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-stone-500 whitespace-nowrap">Receipt:</span>
            <select
              className="h-9 rounded-md border border-stone-200 bg-white px-2.5 text-xs text-stone-700 shadow-sm focus:border-primary focus:outline-none"
              value={receiptFilter}
              onChange={(e) => {
                setReceiptFilter(
                  e.target.value as "all" | "not_generated" | "generated",
                );
              }}
              aria-label="Filter by receipt status"
            >
              <option value="all">All receipts</option>
              <option value="not_generated">Not generated yet</option>
              <option value="generated">Receipt generated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoices Table Card */}
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="rounded-lg border border-red-200 bg-red-50/80 px-4 py-3 text-sm text-red-900">
            {error}
          </div>
        ) : displayedRows.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title={
              receiptFilter === "not_generated"
                ? "No pending receipts"
                : "No invoices"
            }
            description={
              receiptFilter === "not_generated"
                ? "All invoices on this page already have a tax invoice generated."
                : "No invoices matched your filters for this user."
            }
            className="py-12"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-stone-200 text-xs font-semibold text-stone-500">
                <tr>
                  <th className="px-3 py-2">Invoice #</th>
                  <th className="px-3 py-2">Tax Invoice</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Customer</th>
                  <th className="px-3 py-2">Amount</th>
                  <th className="px-3 py-2">Source</th>
                  <th className="px-3 py-2">Linked entity</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Due</th>
                  <th className="px-3 py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {displayedRows.map((row) => (
                  <tr
                    key={row.id}
                    className="cursor-pointer transition-colors hover:bg-stone-50/80"
                    onClick={(e) => {
                      const t = e.target as HTMLElement;
                      if (t.closest("button") || t.closest("a")) return;
                      navigate(`/billing/tax-invoice/${row.id}`);
                    }}
                  >
                    <td className="px-3 py-2.5 font-medium text-stone-900">
                      {row.taxInvoiceNumber?.trim() || `Invoice #${row.id}`}
                    </td>
                    <td className="px-3 py-2.5">
                      {(() => {
                        const rid = receiptIdByInvoiceId[row.id];
                        const taxInvoiceNum = receiptTaxInvoiceNumberByInvoiceId[row.id];
                        if (rid != null && rid > 0) {
                          return (
                            <Link
                              to={`/billing/generated-receipt/${rid}`}
                              className="font-medium text-primary hover:underline"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {taxInvoiceNum || `Receipt #${rid}`}
                            </Link>
                          );
                        }
                        if (Object.hasOwn(receiptIdByInvoiceId, row.id)) {
                          return (
                            <span className="inline-flex items-center rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500 ring-1 ring-stone-200">
                              Not generated yet
                            </span>
                          );
                        }
                        return (
                          <span className="text-xs text-muted-foreground">
                            Checking…
                          </span>
                        );
                      })()}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-stone-600">
                      {formatDocumentDate(row.documentDate)}
                    </td>
                    <td
                      className="max-w-[180px] truncate px-3 py-2.5 text-stone-700"
                      title={row.customerName ?? ""}
                    >
                      {row.customerName?.trim() || "—"}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-medium tabular-nums text-stone-900">
                      {formatMoneyThb(row.grandTotal)}
                    </td>
                    <td className="px-3 py-2.5">
                      {row.entityType != null && isTaxInvoiceEntityType(row.entityType) ? (
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${taxInvoiceEntityBadgeClass(
                            row.entityType,
                          )}`}
                        >
                          {TAX_INVOICE_ENTITY_TYPE_LABEL[row.entityType]}
                        </span>
                      ) : (row.bookingId != null && row.bookingId > 0) ||
                        Boolean(row.linkedBookingReference?.trim()) ||
                        Boolean(row.linkedBookingId?.trim()) ? (
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${taxInvoiceEntityBadgeClass(
                            "BOOKING_CONTRACT",
                          )}`}
                        >
                          {TAX_INVOICE_ENTITY_TYPE_LABEL.BOOKING_CONTRACT}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td
                      className="max-w-[200px] truncate px-3 py-2.5 text-muted-foreground"
                      title={formatTaxInvoiceEntitySummary(row.entityType, row.entityId ?? null, {
                        bookingId: row.bookingId,
                        linkedBookingReference: row.linkedBookingReference,
                      })}
                    >
                      {resolveLinkedEntityTo(row) ? (
                        <Link
                          to={resolveLinkedEntityTo(row)!}
                          onClick={(e) => e.stopPropagation()}
                          className="font-medium text-primary hover:underline"
                        >
                          {formatTaxInvoiceEntitySummary(row.entityType, row.entityId ?? null, {
                            bookingId: row.bookingId,
                            linkedBookingReference: row.linkedBookingReference,
                          })}
                        </Link>
                      ) : (
                        formatTaxInvoiceEntitySummary(row.entityType, row.entityId ?? null, {
                          bookingId: row.bookingId,
                          linkedBookingReference: row.linkedBookingReference,
                        })
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(
                          row.status,
                        )}`}
                      >
                        {row.status || "—"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex flex-col gap-1">
                        {row.dueDate ? (
                          <span className="whitespace-nowrap text-xs tabular-nums text-stone-800">
                            {formatDocumentDate(row.dueDate)}
                          </span>
                        ) : null}
                        {row.dueState ? (
                          <span
                            className={`inline-flex w-fit rounded-full px-2 py-0.5 text-xs font-semibold ${dueStateBadgeClass(
                              row.dueState,
                            )}`}
                          >
                            {row.dueState === "DUE_SOON" ? "Due soon" : "Overdue"}
                          </span>
                        ) : !row.dueDate ? (
                          <span className="text-muted-foreground">—</span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="size-8 p-0"
                            disabled={savingId === row.id}
                            aria-label="Invoice actions"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <MoreVertical className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="min-w-[180px]">
                          <DropdownMenuItem asChild>
                            <Link to={`/billing/tax-invoice/${row.id}`}>
                              <Eye className="size-4" />
                              View detail
                            </Link>
                          </DropdownMenuItem>
                          {(() => {
                            const genRid = receiptIdByInvoiceId[row.id];
                            const isPendingInvoice =
                              (row.status ?? "").toUpperCase() === "PENDING";
                            if (genRid != null && genRid > 0) {
                              return (
                                <>
                                  <DropdownMenuItem asChild>
                                    <Link to={`/billing/generated-receipt/${genRid}`}>
                                      <FileText className="size-4" />
                                      View generated receipt
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link
                                      to={`/billing/receipt/new?receiptId=${genRid}`}
                                    >
                                      <Pencil className="size-4" />
                                      Edit
                                    </Link>
                                  </DropdownMenuItem>
                                </>
                              );
                            }
                            return (
                              <>
                                {Object.hasOwn(receiptIdByInvoiceId, row.id) ? (
                                  <DropdownMenuItem
                                    onSelect={() =>
                                      navigate(
                                        `/billing/receipt/new?fromInvoiceId=${row.id}`,
                                      )
                                    }
                                    disabled={savingId === row.id || isPendingInvoice}
                                  >
                                    <FilePlus2 className="size-4" />
                                    Generate receipt
                                  </DropdownMenuItem>
                                ) : null}
                                <DropdownMenuItem asChild>
                                  <Link
                                    to={`/billing/tax-invoice/new?draftId=${row.id}`}
                                  >
                                    <Pencil className="size-4" />
                                    Edit
                                  </Link>
                                </DropdownMenuItem>
                              </>
                            );
                          })()}
                          <DropdownMenuItem onSelect={() => openStatusModal(row)}>
                            <RefreshCw className="size-4" />
                            Change status
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="mt-4 flex items-center justify-end gap-2 border-t border-stone-100 pt-3">
          <Button
            variant="outline"
            size="sm"
            disabled={!hasPrev || loading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasNext || loading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Change Status Modal */}
      <Dialog
        open={statusModalRow != null}
        onOpenChange={(open) => !open && setStatusModalRow(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change tax invoice status</DialogTitle>
            <DialogDescription>
              {statusModalRow?.taxInvoiceNumber?.trim() ||
                `Invoice #${statusModalRow?.id ?? ""}`}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] space-y-3 overflow-y-auto">
            <p className="text-sm font-medium text-stone-700">New status</p>
            <RadioGroup
              value={statusModalValue}
              onValueChange={(v) => setStatusModalValue(v as TaxInvoiceStatusValue)}
              disabled={
                statusModalRow == null ||
                (savingId != null && savingId === statusModalRow.id)
              }
              className="grid gap-2"
            >
              {TAX_INVOICE_STATUS_OPTIONS.map((s) => {
                const sid = `tax-inv-status-${s}`;
                const selected = statusModalValue === s;
                return (
                  <Label
                    key={s}
                    htmlFor={sid}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-lg border bg-white p-3 transition-colors",
                      selected
                        ? "border-stone-400 bg-stone-50 ring-1 ring-stone-300/80"
                        : "border-stone-200 hover:border-stone-300",
                    )}
                  >
                    <RadioGroupItem value={s} id={sid} className="mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-semibold text-stone-900">{s}</span>
                      <p className="mt-0.5 text-xs leading-snug text-stone-600">
                        {TAX_INVOICE_STATUS_DESCRIPTIONS[s]}
                      </p>
                    </div>
                  </Label>
                );
              })}
            </RadioGroup>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusModalRow(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => void submitStatusFromModal()}
              disabled={savingId != null}
            >
              {savingId != null ? "Saving…" : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete AUTO Invoices Confirmation Modal */}
      <ConfirmAlertDialog
        open={deleteAutoOpen}
        onOpenChange={setDeleteAutoOpen}
        title="Delete all AUTO-prefixed invoices?"
        description="This will soft-delete every tax invoice in your workspace whose invoice number begins with “AUTO”. This action cannot be undone."
        confirmLabel="Delete AUTO invoices"
        cancelLabel="Cancel"
        onConfirm={handleDeleteAutoInvoices}
        pending={deleteAutoPending}
        destructive
      />
    </div>
  );
}

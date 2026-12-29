import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  getReceiptByInvoiceId,
  listReceiptsByInvoiceId,
  receiptDetailNumericId,
} from "@/shared/api/lily-receipt-api";
import {
  postTaxInvoiceSummary,
  type TaxInvoiceListItem,
  getTaxInvoiceTransactions,
  type TaxInvoiceSummary,
  type TaxInvoiceStatusValue,
  TAX_INVOICE_STATUS_DESCRIPTIONS,
  TAX_INVOICE_STATUS_OPTIONS,
  patchTaxInvoiceStatus,
  getTaxInvoiceById,
  deleteAutoPrefixedTaxInvoices,
  postTaxInvoicesPageable,
} from "@/shared/api/lily-tax-invoice-api";
import {
  formatTaxInvoiceEntitySummary,
  isTaxInvoiceEditableStatus,
  isTaxInvoiceEntityType,
  TAX_INVOICE_ENTITY_FORM_OPTIONS,
  TAX_INVOICE_ENTITY_TYPE_LABEL,
  taxInvoiceEntityBadgeClass,
  type TaxInvoiceEntityType,
} from "@/pages/billing/tax-invoice-entity";
import {
  isReceiptDocumentTitle,
  taxInvoiceDraftEditorPath,
} from "@/pages/billing/tax-invoice-document-kind";
import { usePermissionAuthorization } from "@repo/admin-access";
import { RECEIPT_VARIANTS } from "@/pages/billing/receipt-variant";
import { BILLING_PERM } from "@/pages/billing/billing-permission-codes";
import { InvoiceIssueRequirementsDialog } from "@/pages/billing/InvoiceIssueRequirementsDialog";
import { getTaxInvoiceDetailIssueGaps } from "@/pages/billing/invoice-issue-requirements";
import {
  Button,
  ConfirmAlertModal,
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
  Label,
  RadioGroup,
  RadioGroupItem,
  Input,
  showToast,
  TableSkeletonRows,
  cn,
  Pagination,
} from "@repo/ui";
import {
  CreditCard,
  Eye,
  FilePlus2,
  FileText,
  History,
  MoreVertical,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  Stamp,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";
import { TaxInvoicePayDialog } from "@/pages/billing/TaxInvoicePayDialog";
import { TaxInvoiceTransactionsDialog } from "@/pages/billing/TaxInvoiceTransactionsDialog";
import { InvoicePrefixManagerDialog } from "@/pages/billing/InvoicePrefixManagerDialog";
import { ContractDetailDialog } from "@repo/contract-agreement";

function statusBadgeClass(status: string | null | undefined) {
  const s = status ?? "";
  if (s === "PAID" || s === "ISSUED") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  if (s === "RECORDED") {
    return "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200";
  }
  if (s === "FINISHED_APPROVAL") {
    return "bg-teal-50 text-teal-700 ring-1 ring-teal-200";
  }
  if (s === "CANCELLED" || s === "FAILED" || s === "REFUNDED") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  if (s === "DRAFT" || s === "PENDING") {
    return "bg-slate-50 text-slate-700 ring-1 ring-slate-200";
  }
  if (s === "PAYMENT_PENDING") {
    return "bg-sky-50 text-sky-800 ring-1 ring-sky-200";
  }
  if (s === "OVERDUE") {
    return "bg-orange-50 text-orange-800 ring-1 ring-orange-200";
  }
  return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
}

function paymentStatusBadgeClass(paymentStatus: string | null | undefined) {
  const s = (paymentStatus ?? "").toUpperCase();
  if (s === "FULLY_PAID") {
    return "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800";
  }
  if (s === "PARTIAL_PAID") {
    return "bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-800";
  }
  return "bg-slate-50 text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900/40 dark:text-slate-300 dark:ring-slate-800";
}

function formatPaymentStatusLabel(paymentStatus: string | null | undefined): string {
  const s = (paymentStatus ?? "").toUpperCase();
  if (s === "FULLY_PAID") return "Fully paid";
  if (s === "PARTIAL_PAID") return "Partial paid";
  return "Unpaid";
}

function formatMoneyThb(value: string | number | null | undefined): string {
  if (value == null) return "—";
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return String(value);
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 2,
  }).format(n);
}

function formatDocumentDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

/** Summary KPI cards act as shortcuts into the filters below */
function invoiceSummaryCardCls(active: boolean) {
  return cn(
    "w-full rounded-xl px-5 py-4 text-left transition-all",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
    "border hover:shadow-md",
    active && "ring-2 ring-[#E7AE59] ring-offset-1",
  );
}

function dueStateBadgeClass(dueState: string | null | undefined) {
  if (dueState === "OVERDUE") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  if (dueState === "DUE_SOON") {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
  }
  return "bg-slate-50 text-slate-500 ring-1 ring-slate-200";
}

/** ERP Voucher No column: ERP number once posted, otherwise the local voucher state. */
function ErpVoucherCell({ row }: { row: TaxInvoiceListItem }) {
  const local = row.erpVoucherNumber?.trim();
  if (row.erpVoucherStatus === "POSTED" && row.erpVoucherNo?.trim()) {
    return (
      <span
        className="font-medium tabular-nums text-stone-800"
        title={local ? `Local voucher ${local}` : undefined}
      >
        {row.erpVoucherNo.trim()}
      </span>
    );
  }
  if (row.erpVoucherStatus === "FAILED") {
    return (
      <span
        className="inline-flex w-fit rounded-full bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200"
        title={
          local
            ? `Voucher ${local} failed to post to ERP`
            : "ERP post failed"
        }
      >
        ERP post failed
      </span>
    );
  }
  if (row.erpVoucherStatus === "GENERATED") {
    return (
      <span
        className="inline-flex w-fit rounded-full bg-stone-100 px-2 py-0.5 text-xs text-stone-500 ring-1 ring-stone-200"
        title={local ? `Voucher ${local} generated, not posted to ERP` : undefined}
      >
        Not posted
      </span>
    );
  }
  return <span className="text-muted-foreground">—</span>;
}

function resolveLinkedEntityTo(row: TaxInvoiceListItem): string | null {
  const entityType = row.entityType;
  const entityId = row.entityId ?? null;
  const bookingId = row.bookingId ?? null;

  if (entityType === "CUSTOMER_BOOKING" || entityType === "BOOKING_CONTRACT") {
    const id = entityId ?? bookingId;
    return id != null && id > 0 ? `/bookings/customer-bookings/${id}` : null;
  }
  if (entityType === "RENTAL_CONTRACT") {
    return entityId != null && entityId > 0
      ? `/rental-service/${entityId}`
      : null;
  }
  if (entityType === "SERVICE_OFFER") {
    return entityId != null && entityId > 0
      ? `/service-offer/${entityId}`
      : null;
  }
  if (bookingId != null && bookingId > 0) {
    return `/bookings/customer-bookings/${bookingId}`;
  }
  return null;
}

export function BillingInvoicesPage() {
  const navigate = useNavigate();
  const { hasPermission, hasAssignedPermission } = usePermissionAuthorization();
  const canEditPaid = hasPermission(BILLING_PERM.editPaid);
  const canForceIssueInvoice = hasAssignedPermission(
    BILLING_PERM.forceIssueInvoice,
  );
  const canForceIssueReceipt = hasAssignedPermission(
    BILLING_PERM.forceIssueReceipt,
  );
  const [issueGate, setIssueGate] = useState<{
    row: TaxInvoiceListItem;
    nextStatus: TaxInvoiceStatusValue;
    lines: string[];
    approve: boolean;
  } | null>(null);
  const [rows, setRows] = useState<TaxInvoiceListItem[]>([]);
  const [summary, setSummary] = useState<TaxInvoiceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [selectedContractId, setSelectedContractId] = useState<number | null>(
    null,
  );
  const [statusModalRow, setStatusModalRow] =
    useState<TaxInvoiceListItem | null>(null);
  const [statusModalValue, setStatusModalValue] =
    useState<TaxInvoiceStatusValue>("PENDING");
  const [approveRow, setApproveRow] = useState<TaxInvoiceListItem | null>(null);
  const [paymentTargetRow, setPaymentTargetRow] =
    useState<TaxInvoiceListItem | null>(null);
  const [transactionHistoryRow, setTransactionHistoryRow] =
    useState<TaxInvoiceListItem | null>(null);
  const [sourceFilter, setSourceFilter] = useState<
    "all" | TaxInvoiceEntityType
  >("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | TaxInvoiceStatusValue
  >("all");
  const [dueQuickFilter, setDueQuickFilter] = useState<"DUE_SOON" | "OVERDUE" | null>(
    null,
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [dueDateFrom, setDueDateFrom] = useState("");
  const [dueDateTo, setDueDateTo] = useState("");
  /** Lily receipt id per tax invoice id (`null` = none). Filled after `/receipts/list-by-invoice/{id}` checks. */
  const [receiptIdByInvoiceId, setReceiptIdByInvoiceId] = useState<
    Record<number, number | null>
  >({});
  const [receiptTaxInvoiceNumberByInvoiceId, setReceiptTaxInvoiceNumberByInvoiceId] =
    useState<Record<number, string | null>>({});
  const [receiptCountByInvoiceId, setReceiptCountByInvoiceId] = useState<
    Record<number, number>
  >({});
  /** Customer receipts (RC numbers) per tax invoice id, from its payments (`null` = load failed). */
  const [customerReceiptsByInvoiceId, setCustomerReceiptsByInvoiceId] =
    useState<
      Record<number, { id: number; number?: string | null }[] | null>
    >({});
  const [receiptFilter, setReceiptFilter] = useState<
    "all" | "not_generated" | "generated"
  >("all");
  const [deleteAutoOpen, setDeleteAutoOpen] = useState(false);
  const [deleteAutoPending, setDeleteAutoPending] = useState(false);
  const [prefixManagerOpen, setPrefixManagerOpen] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery.trim());
    }, 350);
    return () => window.clearTimeout(t);
  }, [searchQuery]);

  const listScopeFilter = useMemo(() => {
    const f: {
      entityType?: TaxInvoiceEntityType;
      search?: string;
      dueDateFrom?: string;
      dueDateTo?: string;
    } = {};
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
  }, [sourceFilter, debouncedSearchQuery, dueDateFrom, dueDateTo]);

  const loadInvoices = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      const { silent = false } = opts;
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      const [{ data, meta }, summaryData] = await Promise.all([
        postTaxInvoicesPageable({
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
        postTaxInvoiceSummary({ filter: listScopeFilter }),
      ]);
      setRows(data);
      setSummary(summaryData);
      setTotalPages(Math.max(1, Number(meta?.totalPages ?? 1)));
      if (!silent) {
        setLoading(false);
      }
    },
    [
      page,
      pageSize,
      listScopeFilter,
      statusFilter,
      dueQuickFilter,
    ],
  );

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      try {
        await loadInvoices();
      } catch (e: unknown) {
        if (!mounted) return;
        setError(axiosErrorMessage(e, "Failed to load tax invoices"));
        setLoading(false);
      }
    };
    void run();
    return () => {
      mounted = false;
    };
  }, [loadInvoices]);

  useEffect(() => {
    setPage(1);
  }, [
    sourceFilter,
    statusFilter,
    debouncedSearchQuery,
    dueDateFrom,
    dueDateTo,
    dueQuickFilter,
  ]);

  useEffect(() => {
    if (rows.length === 0) {
      setReceiptIdByInvoiceId({});
      setReceiptTaxInvoiceNumberByInvoiceId({});
      setReceiptCountByInvoiceId({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const settled = await Promise.allSettled(
        rows.map(async (row) => {
          const list = await listReceiptsByInvoiceId(row.id);
          const count = list.length;
          const first = list[0] ?? null;
          const rid = first != null ? receiptDetailNumericId(first) : null;
          const taxInvoiceNum =
            first?.document?.taxInvoiceNumber?.trim() ||
            (first as Record<string, unknown> | null)?.taxInvoiceNumber?.toString().trim() ||
            null;
          return [row.id, rid, taxInvoiceNum, count] as const;
        }),
      );
      if (cancelled) return;
      const nextIds: Record<number, number | null> = {};
      const nextNumbers: Record<number, string | null> = {};
      const nextCounts: Record<number, number> = {};
      for (const s of settled) {
        if (s.status === "fulfilled") {
          const [id, rid, taxInvoiceNum, count] = s.value;
          nextIds[id] = rid;
          nextNumbers[id] = taxInvoiceNum;
          nextCounts[id] = count;
        }
      }
      setReceiptIdByInvoiceId(nextIds);
      setReceiptTaxInvoiceNumberByInvoiceId(nextNumbers);
      setReceiptCountByInvoiceId(nextCounts);
    })();
    return () => {
      cancelled = true;
    };
  }, [rows]);

  useEffect(() => {
    if (rows.length === 0) {
      setCustomerReceiptsByInvoiceId({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const settled = await Promise.allSettled(
        rows.map(async (row) => {
          const transactions = await getTaxInvoiceTransactions(row.id);
          const receipts = new Map(
            transactions.flatMap((trx) => {
              const receipt = RECEIPT_VARIANTS.customer.receiptOf(trx);
              return receipt ? [[receipt.id, receipt] as const] : [];
            }),
          );
          return [...receipts.values()];
        }),
      );
      if (cancelled) return;
      setCustomerReceiptsByInvoiceId(
        Object.fromEntries(
          settled.map((result, index) => [
            rows[index]!.id,
            result.status === "fulfilled" ? result.value : null,
          ]),
        ),
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [rows]);

  /**
   * Changing to ISSUED needs company stamp + e-sign. List rows don't carry them, so load the
   * detail; returns true (and opens the requirements modal) when something is missing.
   */
  async function blockedByIssueRequirements(
    row: TaxInvoiceListItem,
    nextStatus: TaxInvoiceStatusValue,
    approve: boolean,
  ): Promise<boolean> {
    if (
      nextStatus !== "ISSUED" ||
      (row.status ?? "").trim().toUpperCase() === "ISSUED"
    ) {
      return false;
    }
    setSavingId(row.id);
    try {
      const detail = await getTaxInvoiceById(row.id);
      const lines = getTaxInvoiceDetailIssueGaps(detail);
      if (lines.length === 0) {
        return false;
      }
      setIssueGate({ row, nextStatus, lines, approve });
      return true;
    } catch {
      // Could not load detail — let the server enforce the rule.
      return false;
    } finally {
      setSavingId(null);
    }
  }

  async function saveStatus(
    row: TaxInvoiceListItem,
    nextStatus: TaxInvoiceStatusValue,
    forceIssue = false,
  ) {
    if (nextStatus === (row.status ?? "")) {
      return;
    }
    if (!forceIssue && (await blockedByIssueRequirements(row, nextStatus, false))) {
      return;
    }
    setSavingId(row.id);
    try {
      await patchTaxInvoiceStatus(row.id, nextStatus, { forceIssue });
      await loadInvoices({ silent: true });
      showToast.success({
        title: "Status updated",
        description: `${row.taxInvoiceNumber ?? `#${row.id}`} → ${nextStatus}${
          forceIssue ? " (force issued)" : ""
        }`,
      });
    } catch (e: unknown) {
      showToast.error({
        title: "Could not update status",
        description: axiosErrorMessage(e, "Unknown error"),
      });
    } finally {
      setSavingId(null);
    }
  }

  async function submitStatusFromModal() {
    if (!statusModalRow) {
      return;
    }
    await saveStatus(statusModalRow, statusModalValue);
    setStatusModalRow(null);
  }

  async function confirmApproveReceipt(
    rowArg: TaxInvoiceListItem | null = approveRow,
    forceIssue = false,
  ) {
    if (!rowArg) {
      return;
    }
    const target = rowArg;
    if (!forceIssue && (await blockedByIssueRequirements(target, "ISSUED", true))) {
      setApproveRow(null);
      return;
    }
    setSavingId(target.id);
    try {
      await patchTaxInvoiceStatus(target.id, "ISSUED", { forceIssue });
      await loadInvoices({ silent: true });
      showToast.success({
        title: "Receipt approved",
        description: `${target.taxInvoiceNumber ?? `#${target.id}`} is now issued${
          forceIssue ? " (force issued)" : ""
        }.`,
      });
      setApproveRow(null);
    } catch (e: unknown) {
      showToast.error({
        title: "Could not approve receipt",
        description: axiosErrorMessage(e, "Unknown error"),
      });
    } finally {
      setSavingId(null);
    }
  }

  function openStatusModal(row: TaxInvoiceListItem) {
    const current = (row.status ?? "DRAFT") as TaxInvoiceStatusValue;
    const safe = TAX_INVOICE_STATUS_OPTIONS.includes(current)
      ? current
      : "DRAFT";
    setStatusModalRow(row);
    setStatusModalValue(safe);
  }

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

  const content = useMemo(() => {
    if (loading) {
      return (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="px-3 py-2">Invoice #</th>
                <th className="px-3 py-2">Tax Invoice</th>
                <th className="px-3 py-2">Receipt No.</th>
                <th className="px-3 py-2">Customer</th>
                <th className="px-3 py-2">Amount</th>
                <th className="px-3 py-2">Source</th>
                <th className="px-3 py-2">Linked entity</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Payment status</th>
                <th className="px-3 py-2">Billing date</th>
                <th className="px-3 py-2">Issued date</th>
                <th className="px-3 py-2">Due</th>
                <th className="px-3 py-2">ERP Voucher No</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody aria-busy>
              <TableSkeletonRows
                columnCount={14}
                rowCount={8}
                tdClassName="px-3 py-2"
              />
            </tbody>
          </table>
        </div>
      );
    }
    if (error) {
      return <p className="text-sm text-destructive">{error}</p>;
    }
    if (displayedRows.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          {receiptFilter === "not_generated"
            ? "No invoices on this page are awaiting tax invoice generation."
            : "No invoices found."}
        </p>
      );
    }
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="px-3 py-2">Invoice #</th>
              <th className="px-3 py-2">Tax Invoice</th>
              <th className="px-3 py-2">Receipt No.</th>
              <th className="px-3 py-2">Customer</th>
              <th className="px-3 py-2">Amount</th>
              <th className="px-3 py-2">Source</th>
              <th className="px-3 py-2">Linked entity</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Payment status</th>
              <th className="px-3 py-2">Billing date</th>
              <th className="px-3 py-2">Issued date</th>
              <th className="px-3 py-2">Due</th>
              <th className="px-3 py-2">ERP Voucher No</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {displayedRows.map((row) => (
              <tr
                key={row.id}
                aria-label={`Open tax invoice ${row.taxInvoiceNumber?.trim() || String(row.id)}`}
                className="cursor-pointer border-b transition-colors hover:bg-muted/80"
                onClick={(e) => {
                  if (!(e.target instanceof HTMLElement)) return;
                  if (
                    e.target.closest(
                      "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                    )
                  ) {
                    return;
                  }
                  navigate(`/billing/tax-invoice/${row.id}`);
                }}
              >
                <td className="px-3 py-2 font-medium">
                  {row.taxInvoiceNumber?.trim() || "—"}
                </td>
                <td className="px-3 py-2">
                  {(() => {
                    const count = receiptCountByInvoiceId[row.id] ?? 0;
                    const rid = receiptIdByInvoiceId[row.id];
                    const taxInvoiceNum = receiptTaxInvoiceNumberByInvoiceId[row.id];
                    if (count > 1) {
                      return (
                        <Link
                          to={`/billing/tax-invoice/${row.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-blue-200 hover:bg-blue-100 hover:text-blue-800 transition-colors"
                          onClick={(e) => e.stopPropagation()}
                          title="This invoice has multiple partial payments. Click to view transactions & receipts."
                        >
                          <Receipt className="size-3" />
                          Multiple receipts ({count})
                        </Link>
                      );
                    }
                    if (count === 1 && rid != null && rid > 0) {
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
                <td className="whitespace-nowrap px-3 py-2">
                  {(() => {
                    const receipts = customerReceiptsByInvoiceId[row.id];
                    if (receipts === undefined) {
                      return (
                        <span className="text-xs text-muted-foreground">
                          Checking…
                        </span>
                      );
                    }
                    if (receipts === null) {
                      return (
                        <span className="text-xs text-muted-foreground">
                          Unavailable
                        </span>
                      );
                    }
                    if (receipts.length === 0) return "—";
                    return (
                      <div className="flex flex-col items-start gap-0.5">
                        {receipts.map((receipt) => (
                          <Link
                            key={receipt.id}
                            to={`${RECEIPT_VARIANTS.customer.detailPath}/${receipt.id}`}
                            className="font-medium text-primary hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {receipt.number || `Receipt #${receipt.id}`}
                          </Link>
                        ))}
                      </div>
                    );
                  })()}
                </td>
                <td
                  className="max-w-[200px] truncate px-3 py-2"
                  title={row.customerName ?? ""}
                >
                  {row.customerName?.trim() || "—"}
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {formatMoneyThb(row.grandTotal)}
                </td>
                <td className="px-3 py-2">
                  {row.entityType != null &&
                  isTaxInvoiceEntityType(row.entityType) ? (
                    row.entityType === "SERVICE_CONTRACT" &&
                    row.entityId != null &&
                    row.entityId > 0 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedContractId(row.entityId!);
                        }}
                        className={`inline-flex cursor-pointer rounded-full px-2 py-0.5 text-xs font-semibold transition-opacity hover:opacity-80 ${taxInvoiceEntityBadgeClass(
                          row.entityType,
                        )}`}
                      >
                        {TAX_INVOICE_ENTITY_TYPE_LABEL[row.entityType]}
                      </button>
                    ) : (
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${taxInvoiceEntityBadgeClass(
                          row.entityType,
                        )}`}
                      >
                        {TAX_INVOICE_ENTITY_TYPE_LABEL[row.entityType]}
                      </span>
                    )
                  ) : row.bookingId != null ? (
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${taxInvoiceEntityBadgeClass(
                        "CUSTOMER_BOOKING",
                      )}`}
                    >
                      {TAX_INVOICE_ENTITY_TYPE_LABEL.CUSTOMER_BOOKING}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td
                  className="max-w-[200px] truncate px-3 py-2 text-muted-foreground"
                  title={formatTaxInvoiceEntitySummary(
                    row.entityType,
                    row.entityId ?? null,
                    {
                      bookingId: row.bookingId,
                      linkedBookingReference: row.linkedBookingReference,
                    },
                  )}
                >
                  {(() => {
                    if (
                      row.entityType === "SERVICE_CONTRACT" &&
                      row.entityId != null &&
                      row.entityId > 0
                    ) {
                      return (
                        <button
                          type="button"
                          className="max-w-full truncate text-left font-medium text-primary hover:underline cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedContractId(row.entityId!);
                          }}
                        >
                          {formatTaxInvoiceEntitySummary(
                            row.entityType,
                            row.entityId,
                            {
                              bookingId: row.bookingId,
                              linkedBookingReference:
                                row.linkedBookingReference,
                            },
                          )}
                        </button>
                      );
                    }
                    const targetLink = resolveLinkedEntityTo(row);
                    if (targetLink) {
                      return (
                        <Link
                          to={targetLink}
                          className="font-medium text-primary hover:underline"
                        >
                          {formatTaxInvoiceEntitySummary(
                            row.entityType,
                            row.entityId ?? null,
                            {
                              bookingId: row.bookingId,
                              linkedBookingReference:
                                row.linkedBookingReference,
                            },
                          )}
                        </Link>
                      );
                    }
                    return formatTaxInvoiceEntitySummary(
                      row.entityType,
                      row.entityId ?? null,
                      {
                        bookingId: row.bookingId,
                        linkedBookingReference: row.linkedBookingReference,
                      },
                    );
                  })()}
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${statusBadgeClass(
                      row.status,
                    )}`}
                  >
                    {row.status || "—"}
                  </span>
                </td>
                <td className="px-3 py-2">
                  <span
                    className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${paymentStatusBadgeClass(
                      row.paymentStatus,
                    )}`}
                  >
                    {formatPaymentStatusLabel(row.paymentStatus)}
                  </span>
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {formatDocumentDate(row.billingDate ?? row.documentDate)}
                </td>
                <td className="px-3 py-2 tabular-nums">
                  {formatDocumentDate(row.documentDate)}
                </td>
                <td className="px-3 py-2">
                  <div className="flex flex-col gap-1">
                    {row.dueDate ? (
                      <span className="text-sm tabular-nums text-stone-800">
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
                <td className="px-3 py-2">
                  <ErpVoucherCell row={row} />
                </td>
                <td className="px-3 py-2 text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0"
                        disabled={savingId === row.id}
                        aria-label="Invoice actions"
                      >
                        <MoreVertical className="size-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-[200px]">
                      <DropdownMenuItem asChild>
                        <Link to={`/billing/tax-invoice/${row.id}`}>
                          <Eye className="size-4" />
                          View detail
                        </Link>
                      </DropdownMenuItem>
                      {(() => {
                        const count = receiptCountByInvoiceId[row.id] ?? 0;
                        const genRid = receiptIdByInvoiceId[row.id];
                        if (count > 1) {
                          return (
                            <DropdownMenuItem asChild>
                              <Link to={`/billing/tax-invoice/${row.id}`}>
                                <Receipt className="size-4" />
                                View receipts ({count})
                              </Link>
                            </DropdownMenuItem>
                          );
                        }
                        if (count === 1 && genRid != null && genRid > 0) {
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
                                  Edit receipt
                                </Link>
                              </DropdownMenuItem>
                            </>
                          );
                        }
                        return null;
                      })()}
                      {isTaxInvoiceEditableStatus(row.status, canEditPaid) ? (
                        <DropdownMenuItem asChild>
                          <Link to={taxInvoiceDraftEditorPath(row)}>
                            <Pencil className="size-4" />
                            Edit
                          </Link>
                        </DropdownMenuItem>
                      ) : null}
                      {isReceiptDocumentTitle(row.documentTitleEn) &&
                      (row.status ?? "").toUpperCase() === "PENDING" ? (
                        <DropdownMenuItem
                          onSelect={() => setApproveRow(row)}
                          disabled={savingId === row.id}
                        >
                          <Stamp className="size-4" />
                          Approve receipt
                        </DropdownMenuItem>
                      ) : null}
                      {(row.status ?? "").toUpperCase() !== "PAID" &&
                      (row.paymentStatus ?? "").toUpperCase() !== "FULLY_PAID" ? (
                        <DropdownMenuItem
                          onSelect={() => setPaymentTargetRow(row)}
                          disabled={savingId === row.id}
                        >
                          <CreditCard className="size-4 text-emerald-600 dark:text-emerald-400" />
                          Pay
                        </DropdownMenuItem>
                      ) : null}
                      <DropdownMenuItem
                        onSelect={() => setTransactionHistoryRow(row)}
                        disabled={savingId === row.id}
                      >
                        <History className="size-4 text-indigo-600 dark:text-indigo-400" />
                        View transaction history
                      </DropdownMenuItem>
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
    );
  }, [
    displayedRows,
    error,
    loading,
    navigate,
    receiptCountByInvoiceId,
    receiptFilter,
    receiptIdByInvoiceId,
    receiptTaxInvoiceNumberByInvoiceId,
    customerReceiptsByInvoiceId,
    savingId,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Billing & Payment" }]}
        title="Invoice"
        description="Invoices linked to a customer booking, service offer, or maintenance request (entityType + entityId)."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="gap-1.5"
              onClick={() => setPrefixManagerOpen(true)}
            >
              <FileText className="size-3.5" aria-hidden />
              Add invoice detail prefixes
            </Button>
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
            <Button size="sm" variant="outline" className="gap-1.5" asChild>
              <Link to="/billing/memos">
                <FileText className="size-3.5" aria-hidden />
                Credit / debit notes
              </Link>
            </Button>
            <Button size="sm" className="gap-1.5" asChild>
              <Link to="/billing/tax-invoice/new">
                <Plus className="size-3.5" aria-hidden />
                Create invoice
              </Link>
            </Button>
          </div>
        }
      />
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
          <button
            type="button"
            className={cn(
              invoiceSummaryCardCls(
                statusFilter === "all" && !dueQuickFilter,
              ),
              "border-slate-200 bg-slate-50/50",
            )}
            onClick={() => {
              setDueQuickFilter(null);
              setStatusFilter("all");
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
              invoiceSummaryCardCls(
                statusFilter === "ISSUED" && !dueQuickFilter,
              ),
              "border-sky-200 bg-sky-50/50",
            )}
            onClick={() => {
              setDueQuickFilter(null);
              setStatusFilter("ISSUED");
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-sky-500" />
              <p className="text-xs font-medium text-sky-700">Issued</p>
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
              invoiceSummaryCardCls(
                statusFilter === "PAID" && !dueQuickFilter,
              ),
              "border-emerald-200 bg-emerald-50/50",
            )}
            onClick={() => {
              setDueQuickFilter(null);
              setStatusFilter("PAID");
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
              setDueQuickFilter("DUE_SOON");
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
              setDueQuickFilter("OVERDUE");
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
      </div>
      <div className="flex flex-col gap-3 rounded-xl border border-stone-200 bg-stone-50/50 p-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0">
          <Input
            className="h-9 min-w-[220px] flex-1 bg-white"
            placeholder="Search invoice # or customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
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
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        {content}
        <div className="mt-4 flex flex-wrap items-center justify-end border-t border-stone-100 pt-4">
          <Pagination
            page={page}
            totalPages={totalPages}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(newSize) => {
              setPageSize(newSize);
              setPage(1);
            }}
            pageSizeOptions={[10, 20, 50, 100]}
            showQuickJumper
            showPageSize
          />
        </div>
      </div>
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
          <div className="space-y-3 max-h-[50vh] overflow-y-auto">
            <p className="text-sm font-medium text-stone-700">New status</p>
            <RadioGroup
              value={statusModalValue}
              onValueChange={(v) =>
                setStatusModalValue(v as TaxInvoiceStatusValue)
              }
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
                    <RadioGroupItem
                      value={s}
                      id={sid}
                      className="mt-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-sm font-semibold text-stone-900">
                        {s}
                      </span>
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
              disabled={
                statusModalRow == null ||
                statusModalValue === (statusModalRow.status ?? "") ||
                (savingId != null && savingId === statusModalRow.id)
              }
            >
              {statusModalRow && savingId === statusModalRow.id
                ? "Saving…"
                : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={approveRow != null}
        onOpenChange={(open) => !open && setApproveRow(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve receipt?</DialogTitle>
            <DialogDescription>
              This marks{" "}
              <span className="font-medium text-stone-900">
                {approveRow?.taxInvoiceNumber?.trim() ||
                  (approveRow ? `Invoice #${approveRow.id}` : "")}
              </span>{" "}
              as <span className="font-medium">ISSUED</span>. Continue?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setApproveRow(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => void confirmApproveReceipt(approveRow, false)}
              disabled={
                approveRow == null ||
                (savingId != null && savingId === approveRow.id)
              }
            >
              {approveRow && savingId === approveRow.id
                ? "Approving…"
                : "Approve receipt"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <InvoiceIssueRequirementsDialog
        open={issueGate != null}
        onOpenChange={(open) => {
          if (!open) setIssueGate(null);
        }}
        lines={issueGate?.lines ?? []}
        documentLabel={
          issueGate && isReceiptDocumentTitle(issueGate.row.documentTitleEn)
            ? "receipt"
            : "invoice"
        }
        onForceIssue={
          issueGate &&
          (isReceiptDocumentTitle(issueGate.row.documentTitleEn)
            ? canForceIssueReceipt
            : canForceIssueInvoice)
            ? () =>
                void (issueGate.approve
                  ? confirmApproveReceipt(issueGate.row, true)
                  : saveStatus(issueGate.row, issueGate.nextStatus, true))
            : undefined
        }
      />

      <ConfirmAlertModal
        open={deleteAutoOpen}
        onOpenChange={setDeleteAutoOpen}
        title="Delete all AUTO invoices?"
        description="This removes every tax invoice whose number starts with AUTO (for example AUTO-SC, AUTO-RC, AUTO-CB). This cannot be undone."
        destructive
        confirmLabel="Delete all"
        pending={deleteAutoPending}
        onConfirm={async () => {
          setDeleteAutoPending(true);
          try {
            const result = await deleteAutoPrefixedTaxInvoices();
            showToast.success({
              title: "AUTO invoices deleted",
              description:
                result.deletedCount > 0
                  ? `${result.deletedCount} invoice${result.deletedCount === 1 ? "" : "s"} removed.`
                  : "No matching invoices were found.",
            });
            setDeleteAutoOpen(false);
            await loadInvoices();
          } catch (e: unknown) {
            showToast.error({
              title: "Delete failed",
              description: axiosErrorMessage(e, "Could not delete AUTO invoices"),
            });
          } finally {
            setDeleteAutoPending(false);
          }
        }}
      />

      <TaxInvoicePayDialog
        open={paymentTargetRow != null}
        onOpenChange={(open) => {
          if (!open) setPaymentTargetRow(null);
        }}
        invoiceId={paymentTargetRow?.id ?? null}
        invoiceNumber={paymentTargetRow?.taxInvoiceNumber}
        grandTotal={paymentTargetRow?.grandTotal}
        defaultAmount={paymentTargetRow?.grandTotal}
        invoiceStatus={paymentTargetRow?.status}
        customerName={paymentTargetRow?.customerName}
        onSuccess={() => {
          void loadInvoices({ silent: true });
        }}
      />

      <TaxInvoiceTransactionsDialog
        open={transactionHistoryRow != null}
        onOpenChange={(open) => {
          if (!open) setTransactionHistoryRow(null);
        }}
        invoiceId={transactionHistoryRow?.id ?? null}
        invoiceNumber={transactionHistoryRow?.taxInvoiceNumber}
        customerName={transactionHistoryRow?.customerName}
      />

      {selectedContractId != null ? (
        <ContractDetailDialog
          open={selectedContractId != null}
          onOpenChange={(open) => {
            if (!open) setSelectedContractId(null);
          }}
          contractId={selectedContractId}
        />
      ) : null}

      <InvoicePrefixManagerDialog
        open={prefixManagerOpen}
        onOpenChange={setPrefixManagerOpen}
      />
    </div>
  );
}

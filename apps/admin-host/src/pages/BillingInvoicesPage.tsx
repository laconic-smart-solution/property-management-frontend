import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getSessionUserNumericId } from "@/shared/auth/session-user-id";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  getReceiptByInvoiceId,
  postGenerateReceipt,
  receiptDetailNumericId,
  RECEIPT_GENERATE_FIXED_DOCUMENT_TITLE,
  RECEIPT_GENERATE_FIXED_FOOTER_LABEL,
} from "@/shared/api/lily-receipt-api";
import {
  postTaxInvoiceSummary,
  type TaxInvoiceListItem,
  type TaxInvoiceSummary,
  type TaxInvoiceStatusValue,
  TAX_INVOICE_STATUS_DESCRIPTIONS,
  TAX_INVOICE_STATUS_OPTIONS,
  patchTaxInvoiceStatus,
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
  Skeleton,
  showToast,
  todayDmyString,
  cn,
} from "@repo/ui";
import {
  Eye,
  FilePlus2,
  FileText,
  MoreVertical,
  Pencil,
  Plus,
  RefreshCw,
  Stamp,
  Trash2,
} from "lucide-react";
import { PageHeader } from "@/components/shell/PageHeader";

function statusBadgeClass(status: string | null | undefined) {
  const s = status ?? "";
  if (s === "PAID" || s === "ISSUED") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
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

const DMY_RE = /^\d{2}\/\d{2}\/\d{4}$/;

/** Parse Lily / API `detail.documentDate` or ISO date into DD/MM/YYYY. */
function normalizeDetailDateToDmy(
  raw: string | null | undefined,
): string | null {
  if (!raw?.trim()) return null;
  const t = raw.trim();
  if (DMY_RE.test(t)) return t;
  const isoM = /^(\d{4})-(\d{2})-(\d{2})/.exec(t);
  if (isoM) {
    const [, y, mo, d] = isoM;
    return `${d}/${mo}/${y}`;
  }
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return null;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
}

function taxInvoiceListDocumentDateToDmy(
  iso: string | null | undefined,
): string | null {
  if (!iso?.trim()) return null;
  return normalizeDetailDateToDmy(iso);
}

function resolveLinkedEntityTo(row: TaxInvoiceListItem): string | null {
  const entityType = row.entityType;
  const entityId = row.entityId ?? null;
  const bookingId = row.bookingId ?? null;

  if (entityType === "CUSTOMER_BOOKING") {
    const id = entityId ?? bookingId;
    return id != null && id > 0 ? `/bookings/customer-bookings/${id}` : null;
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
  const [rows, setRows] = useState<TaxInvoiceListItem[]>([]);
  const [summary, setSummary] = useState<TaxInvoiceSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(1);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [statusModalRow, setStatusModalRow] =
    useState<TaxInvoiceListItem | null>(null);
  const [statusModalValue, setStatusModalValue] =
    useState<TaxInvoiceStatusValue>("PENDING");
  const [approveRow, setApproveRow] = useState<TaxInvoiceListItem | null>(null);
  const [sourceFilter, setSourceFilter] = useState<
    "all" | TaxInvoiceEntityType
  >("all");
  const [statusFilter, setStatusFilter] = useState<
    "all" | TaxInvoiceStatusValue
  >("all");
  const [dueQuickFilter, setDueQuickFilter] = useState<"DUE_SOON" | "OVERDUE" | null>(
    null,
  );
  const [recurringQuickFilter, setRecurringQuickFilter] = useState(false);
  const [taxInvoiceNumberQuery, setTaxInvoiceNumberQuery] = useState("");
  const [debouncedTaxInvoiceNumberQuery, setDebouncedTaxInvoiceNumberQuery] =
    useState("");
  /** Lily receipt id per tax invoice id (`null` = none). Filled after `/receipts/by-invoice/{id}` checks. */
  const [receiptIdByInvoiceId, setReceiptIdByInvoiceId] = useState<
    Record<number, number | null>
  >({});
  const [generateReceiptRow, setGenerateReceiptRow] =
    useState<TaxInvoiceListItem | null>(null);
  const [generateReceiptPrefillLoading, setGenerateReceiptPrefillLoading] =
    useState(false);
  const [generateReceiptDocumentDate, setGenerateReceiptDocumentDate] =
    useState("");
  const [generateReceiptDocumentTitle, setGenerateReceiptDocumentTitle] =
    useState("");
  const [generateReceiptFooterLabel, setGenerateReceiptFooterLabel] =
    useState("");
  const [deleteAutoOpen, setDeleteAutoOpen] = useState(false);
  const [deleteAutoPending, setDeleteAutoPending] = useState(false);

  const closeGenerateReceiptDialog = useCallback(() => {
    setGenerateReceiptRow(null);
    setGenerateReceiptDocumentDate("");
    setGenerateReceiptDocumentTitle("");
    setGenerateReceiptFooterLabel("");
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedTaxInvoiceNumberQuery(taxInvoiceNumberQuery.trim());
    }, 350);
    return () => window.clearTimeout(t);
  }, [taxInvoiceNumberQuery]);

  const listScopeFilter = useMemo(() => {
    const f: {
      entityType?: TaxInvoiceEntityType;
      taxInvoiceNumber?: string;
    } = {};
    if (sourceFilter !== "all") {
      f.entityType = sourceFilter;
    }
    if (debouncedTaxInvoiceNumberQuery) {
      f.taxInvoiceNumber = debouncedTaxInvoiceNumberQuery;
    }
    return f;
  }, [sourceFilter, debouncedTaxInvoiceNumberQuery]);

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
            ...(recurringQuickFilter ? { recurringOnly: true } : {}),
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
      recurringQuickFilter,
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
    debouncedTaxInvoiceNumberQuery,
    dueQuickFilter,
    recurringQuickFilter,
  ]);

  useEffect(() => {
    if (rows.length === 0) {
      setReceiptIdByInvoiceId({});
      return;
    }
    let cancelled = false;
    void (async () => {
      const settled = await Promise.allSettled(
        rows.map(async (row) => {
          const r = await getReceiptByInvoiceId(row.id);
          const rid = r != null ? receiptDetailNumericId(r) : null;
          return [row.id, rid] as const;
        }),
      );
      if (cancelled) return;
      const next: Record<number, number | null> = {};
      for (const s of settled) {
        if (s.status === "fulfilled") {
          const [id, rid] = s.value;
          next[id] = rid;
        }
      }
      setReceiptIdByInvoiceId(next);
    })();
    return () => {
      cancelled = true;
    };
  }, [rows]);

  const openGenerateReceiptDialog = useCallback(
    async (row: TaxInvoiceListItem) => {
      setGenerateReceiptRow(row);
      setGenerateReceiptPrefillLoading(true);
      try {
        const existing = await getReceiptByInvoiceId(row.id);
        const fromDetail = normalizeDetailDateToDmy(
          existing?.detail?.documentDate,
        );
        const fromList = taxInvoiceListDocumentDateToDmy(row.documentDate);
        setGenerateReceiptDocumentDate(
          fromDetail ?? fromList ?? todayDmyString(),
        );
        const existingTitle = existing?.detail?.documentTitle?.trim();
        const existingFooter = existing?.detail?.footerDocumentLabel?.trim();
        setGenerateReceiptDocumentTitle(
          existingTitle && existingTitle.length > 0
            ? existingTitle
            : RECEIPT_GENERATE_FIXED_DOCUMENT_TITLE,
        );
        setGenerateReceiptFooterLabel(
          existingFooter && existingFooter.length > 0
            ? existingFooter
            : RECEIPT_GENERATE_FIXED_FOOTER_LABEL,
        );
      } catch (e: unknown) {
        showToast.error({
          title: "Could not load receipt defaults",
          description: axiosErrorMessage(e, "Using invoice date on the form."),
        });
        setGenerateReceiptDocumentDate(
          taxInvoiceListDocumentDateToDmy(row.documentDate) ?? todayDmyString(),
        );
        setGenerateReceiptDocumentTitle(RECEIPT_GENERATE_FIXED_DOCUMENT_TITLE);
        setGenerateReceiptFooterLabel(RECEIPT_GENERATE_FIXED_FOOTER_LABEL);
      } finally {
        setGenerateReceiptPrefillLoading(false);
      }
    },
    [],
  );

  const submitGenerateReceiptFromDialog = useCallback(async () => {
    if (!generateReceiptRow) return;
    const receiveByUserId = getSessionUserNumericId();
    if (receiveByUserId == null) {
      showToast.error({
        title: "Missing user id",
        description:
          "Sign in again so your Lily user id is available for “received by”.",
      });
      return;
    }
    const dmy = generateReceiptDocumentDate.trim();
    if (!DMY_RE.test(dmy)) {
      showToast.error({
        title: "Invalid document date",
        description: "Use DD/MM/YYYY.",
      });
      return;
    }
    const docTitle = generateReceiptDocumentTitle.trim();
    const footerLbl = generateReceiptFooterLabel.trim();
    if (!docTitle) {
      showToast.error({
        title: "Document title required",
        description: "Enter a document title for the receipt.",
      });
      return;
    }
    if (!footerLbl) {
      showToast.error({
        title: "Footer label required",
        description: "Enter a footer document label for the receipt.",
      });
      return;
    }
    setSavingId(generateReceiptRow.id);
    try {
      const created = await postGenerateReceipt({
        invoiceId: generateReceiptRow.id,
        approveByUserId: receiveByUserId,
        approvedDate: new Date().toISOString(),
        detail: {
          documentTitle: docTitle,
          documentDate: dmy,
          footerDocumentLabel: footerLbl,
        },
      });
      const rid = receiptDetailNumericId(created);
      if (rid != null) {
        setReceiptIdByInvoiceId((prev) => ({
          ...prev,
          [generateReceiptRow.id]: rid,
        }));
      }
      showToast.success({
        title: "Receipt generated",
        description: `${generateReceiptRow.taxInvoiceNumber ?? `#${generateReceiptRow.id}`} — recorded as received by you.`,
      });
      closeGenerateReceiptDialog();
      await loadInvoices({ silent: true });
    } catch (e: unknown) {
      showToast.error({
        title: "Could not generate receipt",
        description: axiosErrorMessage(e, "Unknown error"),
      });
    } finally {
      setSavingId(null);
    }
  }, [
    closeGenerateReceiptDialog,
    generateReceiptDocumentDate,
    generateReceiptDocumentTitle,
    generateReceiptFooterLabel,
    generateReceiptRow,
    loadInvoices,
  ]);

  async function saveStatus(
    row: TaxInvoiceListItem,
    nextStatus: TaxInvoiceStatusValue,
  ) {
    if (nextStatus === (row.status ?? "")) {
      return;
    }
    setSavingId(row.id);
    try {
      await patchTaxInvoiceStatus(row.id, nextStatus);
      await loadInvoices({ silent: true });
      showToast.success({
        title: "Status updated",
        description: `${row.taxInvoiceNumber ?? `#${row.id}`} → ${nextStatus}`,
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

  async function confirmApproveReceipt() {
    if (!approveRow) {
      return;
    }
    setSavingId(approveRow.id);
    try {
      await patchTaxInvoiceStatus(approveRow.id, "ISSUED");
      await loadInvoices({ silent: true });
      showToast.success({
        title: "Receipt approved",
        description: `${approveRow.taxInvoiceNumber ?? `#${approveRow.id}`} is now issued.`,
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

  const hasPrev = page > 1;
  const hasNext = page < totalPages;

  const content = useMemo(() => {
    if (loading) {
      return (
        <div className="space-y-2">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </div>
      );
    }
    if (error) {
      return <p className="text-sm text-destructive">{error}</p>;
    }
    if (rows.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">No tax invoices found.</p>
      );
    }
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="px-3 py-2">Invoice #</th>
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
          <tbody>
            {rows.map((row) => (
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
                  {formatDocumentDate(row.documentDate)}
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
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${taxInvoiceEntityBadgeClass(
                        row.entityType,
                      )}`}
                    >
                      {TAX_INVOICE_ENTITY_TYPE_LABEL[row.entityType]}
                    </span>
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
                  {resolveLinkedEntityTo(row) ? (
                    <Link
                      to={resolveLinkedEntityTo(row)!}
                      className="font-medium text-primary hover:underline"
                    >
                      {formatTaxInvoiceEntitySummary(
                        row.entityType,
                        row.entityId ?? null,
                        {
                          bookingId: row.bookingId,
                          linkedBookingReference: row.linkedBookingReference,
                        },
                      )}
                    </Link>
                  ) : (
                    formatTaxInvoiceEntitySummary(
                      row.entityType,
                      row.entityId ?? null,
                      {
                        bookingId: row.bookingId,
                        linkedBookingReference: row.linkedBookingReference,
                      },
                    )
                  )}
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
                        const genRid = receiptIdByInvoiceId[row.id];
                        const isPendingInvoice =
                          (row.status ?? "").toUpperCase() === "PENDING";
                        if (genRid != null && genRid > 0) {
                          return (
                            <DropdownMenuItem asChild>
                              <Link to={`/billing/generated-receipt/${genRid}`}>
                                <FileText className="size-4" />
                                View generated receipt
                              </Link>
                            </DropdownMenuItem>
                          );
                        }
                        if (Object.hasOwn(receiptIdByInvoiceId, row.id)) {
                          return (
                            <DropdownMenuItem
                              onSelect={() =>
                                void openGenerateReceiptDialog(row)
                              }
                              disabled={savingId === row.id || isPendingInvoice}
                            >
                              <FilePlus2 className="size-4" />
                              Generate receipt
                            </DropdownMenuItem>
                          );
                        }
                        return (
                          <DropdownMenuItem disabled>
                            <FilePlus2 className="size-4" />
                            Generate receipt…
                          </DropdownMenuItem>
                        );
                      })()}
                      {isTaxInvoiceEditableStatus(row.status) ? (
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
    error,
    loading,
    openGenerateReceiptDialog,
    receiptIdByInvoiceId,
    rows,
    savingId,
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: "Billing & Payment" }]}
        title="Tax invoices"
        description="Tax invoices linked to a customer booking, service offer, or maintenance request (entityType + entityId)."
        actions={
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
              <Link to="/billing/tax-invoice/new">
                <Plus className="size-3.5" aria-hidden />
                Create invoice
              </Link>
            </Button>
          </div>
        }
      />
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
          <button
            type="button"
            className={cn(
              invoiceSummaryCardCls(
                statusFilter === "PENDING" &&
                  !dueQuickFilter &&
                  !recurringQuickFilter,
              ),
              "border-orange-200 bg-orange-50/50",
            )}
            onClick={() => {
              setRecurringQuickFilter(false);
              setDueQuickFilter(null);
              setStatusFilter("PENDING");
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-orange-500" />
              <p className="text-xs font-medium text-orange-700">Pending</p>
            </div>
            <p className="mt-1 text-2xl font-semibold text-orange-900">
              {summary?.pending ?? 0}
            </p>
          </button>
          <button
            type="button"
            className={cn(
              invoiceSummaryCardCls(
                statusFilter === "PAID" &&
                  !dueQuickFilter &&
                  !recurringQuickFilter,
              ),
              "border-emerald-200 bg-emerald-50/50",
            )}
            onClick={() => {
              setRecurringQuickFilter(false);
              setDueQuickFilter(null);
              setStatusFilter("PAID");
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-emerald-500" />
              <p className="text-xs font-medium text-emerald-700">Paid</p>
            </div>
            <p className="mt-1 text-2xl font-semibold text-emerald-900">
              {summary?.paid ?? 0}
            </p>
          </button>

          <button
            type="button"
            className={cn(
              invoiceSummaryCardCls(dueQuickFilter === "DUE_SOON"),
              "border-amber-200 bg-amber-50/50",
            )}
            onClick={() => {
              setRecurringQuickFilter(false);
              setStatusFilter("all");
              setDueQuickFilter("DUE_SOON");
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-amber-500" />
              <p className="text-xs font-medium text-amber-700">Due soon</p>
            </div>
            <p className="mt-1 text-2xl font-semibold text-amber-900">
              {summary?.dueSoon ?? 0}
            </p>
          </button>
          <button
            type="button"
            className={cn(
              invoiceSummaryCardCls(dueQuickFilter === "OVERDUE"),
              "border-rose-200 bg-rose-50/50",
            )}
            onClick={() => {
              setRecurringQuickFilter(false);
              setStatusFilter("all");
              setDueQuickFilter("OVERDUE");
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-rose-500" />
              <p className="text-xs font-medium text-rose-700">Overdue</p>
            </div>
            <p className="mt-1 text-2xl font-semibold text-rose-900">
              {summary?.overdue ?? 0}
            </p>
          </button>
          <button
            type="button"
            className={cn(
              invoiceSummaryCardCls(recurringQuickFilter),
              "border-indigo-200 bg-indigo-50/50",
            )}
            onClick={() => {
              setDueQuickFilter(null);
              setStatusFilter("all");
              setRecurringQuickFilter(true);
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-indigo-500" />
              <p className="text-xs font-medium text-indigo-700">Recurring</p>
            </div>
            <p className="mt-1 text-2xl font-semibold text-indigo-900">
              {summary?.recurringCount ?? 0}
            </p>
          </button>
          <Link
            to="/analytics/revenue"
            className={cn(
              "block rounded-xl border border-[#E7AE59]/30 bg-[#FDF6EB] px-5 py-4 transition-all",
              "hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            )}
          >
            <p className="text-xs font-medium text-[#8B6520]">Revenue</p>
            <p className="mt-1 text-2xl font-semibold text-[#8B6520]">
              {formatMoneyThb(summary?.revenue)}
            </p>
          </Link>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Input
          className="h-9 w-full max-w-[520px] min-w-[320px]"
          placeholder="Search invoice #..."
          value={taxInvoiceNumberQuery}
          onChange={(e) => setTaxInvoiceNumberQuery(e.target.value)}
          aria-label="Search by tax invoice number"
        />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="text-sm text-muted-foreground">Source:</span>
          <select
            className="h-9 rounded-md border border-stone-200 bg-white px-2 text-sm"
            value={sourceFilter}
            onChange={(e) => {
              setDueQuickFilter(null);
              setRecurringQuickFilter(false);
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
          <span className="ml-3 text-sm text-muted-foreground">Status:</span>
          <select
            className="h-9 rounded-md border border-stone-200 bg-white px-2 text-sm"
            value={statusFilter}
            onChange={(e) => {
              setDueQuickFilter(null);
              setRecurringQuickFilter(false);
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
      </div>
      <div className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        {content}
        <div className="mt-4 flex items-center justify-end gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={!hasPrev}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">
            Page {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!hasNext}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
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
        open={generateReceiptRow != null}
        onOpenChange={(open) => {
          if (!open) {
            closeGenerateReceiptDialog();
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Generate receipt</DialogTitle>
            <DialogDescription>
              {generateReceiptRow?.taxInvoiceNumber?.trim() ||
                (generateReceiptRow ? `Invoice #${generateReceiptRow.id}` : "")}
              . Title, footer, and date are editable. Values prefilled from{" "}
              <span className="font-medium">GET /receipts/by-invoice</span> and
              invoice date when available.
            </DialogDescription>
          </DialogHeader>
          {generateReceiptPrefillLoading ? (
            <div className="space-y-2 py-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
            </div>
          ) : (
            <div className="grid gap-4 py-1">
              <div className="space-y-2">
                <Label htmlFor="gen-receipt-doc-title">Document title</Label>
                <Input
                  id="gen-receipt-doc-title"
                  value={generateReceiptDocumentTitle}
                  onChange={(e) =>
                    setGenerateReceiptDocumentTitle(e.target.value)
                  }
                  placeholder={RECEIPT_GENERATE_FIXED_DOCUMENT_TITLE}
                  autoComplete="off"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gen-receipt-doc-date">Document date</Label>
                <Input
                  id="gen-receipt-doc-date"
                  value={generateReceiptDocumentDate}
                  onChange={(e) =>
                    setGenerateReceiptDocumentDate(e.target.value)
                  }
                  placeholder="DD/MM/YYYY"
                  autoComplete="off"
                />
                <p className="text-xs text-stone-500">Editable — DD/MM/YYYY</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="gen-receipt-footer">
                  Footer document label
                </Label>
                <Input
                  id="gen-receipt-footer"
                  value={generateReceiptFooterLabel}
                  onChange={(e) =>
                    setGenerateReceiptFooterLabel(e.target.value)
                  }
                  placeholder={RECEIPT_GENERATE_FIXED_FOOTER_LABEL}
                  autoComplete="off"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                closeGenerateReceiptDialog();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={() => void submitGenerateReceiptFromDialog()}
              disabled={
                generateReceiptRow == null ||
                generateReceiptPrefillLoading ||
                (savingId != null && savingId === generateReceiptRow.id)
              }
            >
              {generateReceiptRow && savingId === generateReceiptRow.id
                ? "Generating…"
                : "Generate receipt"}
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
              onClick={() => void confirmApproveReceipt()}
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
    </div>
  );
}

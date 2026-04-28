import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { axiosErrorMessage } from "@/shared/api/axios-error-message";
import {
  type TaxInvoiceListItem,
  type TaxInvoiceStatusValue,
  TAX_INVOICE_STATUS_DESCRIPTIONS,
  TAX_INVOICE_STATUS_OPTIONS,
  patchTaxInvoiceStatus,
  postTaxInvoicesPageable,
} from "@/shared/api/lily-tax-invoice-api";
import {
  formatTaxInvoiceEntitySummary,
  isTaxInvoiceEditableStatus,
  isTaxInvoiceEntityType,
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
  Skeleton,
  showToast,
  cn,
} from "@repo/ui";
import { Eye, MoreVertical, Pencil, RefreshCw, Stamp } from "lucide-react";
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

function resolveLinkedEntityTo(row: TaxInvoiceListItem): string | null {
  const entityType = row.entityType;
  const entityId = row.entityId ?? null;
  const bookingId = row.bookingId ?? null;

  if (entityType === "CUSTOMER_BOOKING") {
    const id = entityId ?? bookingId;
    return id != null && id > 0 ? `/bookings/customer-bookings/${id}` : null;
  }
  if (entityType === "SERVICE_OFFER") {
    return entityId != null && entityId > 0 ? `/service-offer/${entityId}` : null;
  }
  if (bookingId != null && bookingId > 0) {
    return `/bookings/customer-bookings/${bookingId}`;
  }
  return null;
}

export function BillingInvoicesPage() {
  const [rows, setRows] = useState<TaxInvoiceListItem[]>([]);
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

  const loadInvoices = useCallback(
    async (opts: { silent?: boolean } = {}) => {
      const { silent = false } = opts;
      if (!silent) {
        setLoading(true);
      }
      setError(null);
      const { data, meta } = await postTaxInvoicesPageable({
        pageNumber: page,
        pageSize,
        sortBy: "documentDate",
        sortOrder: "DESC",
        filter: {
          ...(sourceFilter !== "all" ? { entityType: sourceFilter } : {}),
        },
      });
      setRows(data);
      setTotalPages(Math.max(1, Number(meta?.totalPages ?? 1)));
      if (!silent) {
        setLoading(false);
      }
    },
    [page, pageSize, sourceFilter],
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
  }, [sourceFilter]);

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
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b">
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
  }, [error, loading, rows, savingId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <PageHeader
          breadcrumbs={[{ label: "Billing & Payment" }]}
          title="Tax invoices"
          description="Lily e‑tax invoices linked to a customer booking or a service offer (entityType + entityId)."
        />
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/billing/tax-invoice/new">New tax invoice</Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/billing/receipt/new">New invoice & receipt</Link>
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Source:</span>
        <select
          className="h-9 rounded-md border border-stone-200 bg-white px-2 text-sm"
          value={sourceFilter}
          onChange={(e) =>
            setSourceFilter(e.target.value as "all" | TaxInvoiceEntityType)
          }
          aria-label="Filter by invoice source"
        >
          <option value="all">All sources</option>
          <option value="CUSTOMER_BOOKING">Customer booking</option>
          <option value="SERVICE_OFFER">Service offer</option>
        </select>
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
                  <div
                    key={s}
                    className={cn(
                      "flex gap-3 rounded-lg border bg-white p-3 transition-colors",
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
                      <Label
                        htmlFor={sid}
                        className="cursor-pointer text-sm font-semibold text-stone-900"
                      >
                        {s}
                      </Label>
                      <p className="mt-0.5 text-xs leading-snug text-stone-600">
                        {TAX_INVOICE_STATUS_DESCRIPTIONS[s]}
                      </p>
                    </div>
                  </div>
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
    </div>
  );
}

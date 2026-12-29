import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CustomerBookingFormDialog } from "../components/CustomerBookingFormDialog";
import { usePagination } from "@repo/hooks";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Label,
  RadioGroup,
  RadioGroupItem,
  showToast,
  cn,
} from "@repo/ui";
import { CheckCircle2, Eye, MoreHorizontal, Pencil, Plus, RefreshCw, Search, Trash2, XCircle } from "lucide-react";
import { PageHeader } from "../components/PageHeader";
import { TablePagination } from "../components/TablePagination";
import { WalkInPassPanel } from "../components/WalkInPassPanel";
import { extractApiErrorMessage } from "../shared/api/extract-api-error-message";
import { canAdminEditCustomerBookingStatus } from "../shared/lib/admin-customer-booking-edit";
import {
  customerBookingBreadcrumbs,
  currentLocationKey,
} from "../shared/lib/customer-booking-breadcrumbs";
import { bookingService } from "../shared/services/booking.service";
import type {
  CustomerBooking,
  CustomerBookingStatus,
  ReservationSummary,
} from "../shared/types/booking.types";

const CUSTOMER_BOOKING_STATUS_OPTIONS: CustomerBookingStatus[] = [
  "PENDING_APPROVAL",
  "APPROVED",
  "CONFIRMED",
  "CANCELLED",
  "REJECTED",
];

const CUSTOMER_BOOKING_STATUS_DESCRIPTIONS: Record<CustomerBookingStatus, string> = {
  PENDING_APPROVAL: "Awaiting staff review before approval.",
  APPROVED: "Staff approved; booking can move toward confirmation.",
  CONFIRMED: "Booking is confirmed for the selected slot(s).",
  CANCELLED: "Cancelled — slot may be released depending on policy.",
  REJECTED: "Staff rejected this booking request.",
};

function customerStatusBadgeClass(status: CustomerBookingStatus): string {
  const map: Record<CustomerBookingStatus, string> = {
    PENDING_APPROVAL: "bg-orange-50 text-orange-700",
    APPROVED: "bg-sky-50 text-sky-700",
    CONFIRMED: "bg-teal-50 text-teal-700",
    CANCELLED: "bg-stone-100 text-stone-700",
    REJECTED: "bg-red-50 text-red-700",
  };
  return map[status];
}

function formatCustomerStatus(status: CustomerBookingStatus): string {
  return status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export function CustomerBookingsPage() {
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const showModuleHeader = pathname.startsWith("/bookings");
  const fromKey = currentLocationKey(pathname, search);
  const [rows, setRows] = useState<CustomerBooking[]>([]);
  const [summary, setSummary] = useState<ReservationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CustomerBookingStatus>("ALL");
  const [totalCount, setTotalCount] = useState(0);
  const { page, pageSize, setPage, setPageSize } = usePagination({
    defaultPage: 1,
    defaultPageSize: 10,
  });
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [confirmAction, setConfirmAction] = useState<{
    id: string;
    nextStatus: CustomerBookingStatus;
    title: string;
    description: string;
    destructive?: boolean;
  } | null>(null);
  const [statusModalRow, setStatusModalRow] = useState<CustomerBooking | null>(null);
  const [statusModalValue, setStatusModalValue] =
    useState<CustomerBookingStatus>("PENDING_APPROVAL");
  const [savingStatusId, setSavingStatusId] = useState<string | null>(null);
  /** Just confirmed day pass whose door PIN is on screen. */
  const [doorPinRow, setDoorPinRow] = useState<CustomerBooking | null>(null);
  const [deleteRow, setDeleteRow] = useState<CustomerBooking | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQuery(query.trim()), 400);
    return () => window.clearTimeout(t);
  }, [query]);

  const refetchSummary = useCallback(() => {
    void bookingService
      .postCustomerBookingAdminSummary({
        filter: debouncedQuery ? { bookingReference: debouncedQuery } : {},
      })
      .then(setSummary)
      .catch(() => setSummary(null));
  }, [debouncedQuery]);

  useEffect(() => {
    refetchSummary();
  }, [refetchSummary, refreshKey]);

  useEffect(() => {
    const handleBookingChanged = () => {
      setRefreshKey((k) => k + 1);
    };
    window.addEventListener("property-booking-changed", handleBookingChanged);
    return () => {
      window.removeEventListener("property-booking-changed", handleBookingChanged);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void bookingService
      .pageCustomerBookings({
        pageNumber: page,
        pageSize,
        sortBy: "createdAt",
        sortOrder: "DESC",
        filter: {
          bookingReference: debouncedQuery || undefined,
          status: statusFilter === "ALL" ? undefined : statusFilter,
        },
      })
      .then((res) => {
        if (cancelled) return;
        setRows(res.data);
        setTotalCount(res.totalCount);
      })
      .catch((e: unknown) => {
        if (cancelled) return;
        setLoadError(extractApiErrorMessage(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [page, pageSize, debouncedQuery, statusFilter, refreshKey]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQuery, statusFilter, pageSize]);

  function showUpdated(updated: CustomerBooking, successDescription: string) {
    // The PIN stays out of the rows: they are passed on as navigation state.
    const { walk_in_pass, door_pin_warning, ...row } = updated;
    setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)));
    refetchSummary();
    if (door_pin_warning) {
      showToast.warning({ title: "Door PIN not removed", description: door_pin_warning });
    } else {
      showToast.success({ title: "Booking updated", description: successDescription });
    }
    if (walk_in_pass) setDoorPinRow(updated);
  }

  async function applyStatus(id: string, nextStatus: CustomerBookingStatus) {
    setSavingStatusId(id);
    try {
      const updated = await bookingService.updateCustomerBookingStatus(id, nextStatus);
      if (!updated) return;
      setConfirmAction(null);
      showUpdated(updated, `Status set to ${formatCustomerStatus(nextStatus)}`);
    } catch (e: unknown) {
      showToast.error({
        title: "Could not update booking",
        description: extractApiErrorMessage(e),
      });
    } finally {
      setSavingStatusId(null);
    }
  }

  async function deleteBooking(row: CustomerBooking) {
    let doorPinWarning: string | undefined;
    try {
      doorPinWarning = await bookingService.deleteCustomerBooking(row.id);
    } catch (e: unknown) {
      showToast.error({
        title: "Could not delete booking",
        description: extractApiErrorMessage(e),
      });
      throw e; // keeps the confirm dialog open
    }
    if (doorPinWarning) {
      showToast.warning({ title: "Booking deleted", description: doorPinWarning });
    } else {
      showToast.success({
        title: "Booking deleted",
        description: row.booking_reference || row.id,
      });
    }
    setRefreshKey((k) => k + 1);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("property-booking-changed"));
    }
  }

  function openStatusModal(row: CustomerBooking) {
    setStatusModalRow(row);
    setStatusModalValue(row.status);
  }

  async function submitStatusFromModal() {
    if (!statusModalRow) return;
    if (statusModalValue === statusModalRow.status) return;
    setSavingStatusId(statusModalRow.id);
    try {
      const updated = await bookingService.updateCustomerBookingStatus(
        statusModalRow.id,
        statusModalValue,
      );
      if (updated) {
        showUpdated(
          updated,
          `${statusModalRow.booking_reference || statusModalRow.id} → ${formatCustomerStatus(statusModalValue)}`,
        );
        if (typeof window !== "undefined") {
          window.dispatchEvent(new CustomEvent("property-booking-changed"));
        }
      }
      setStatusModalRow(null);
    } catch (e: unknown) {
      showToast.error({
        title: "Could not update status",
        description: extractApiErrorMessage(e),
      });
    } finally {
      setSavingStatusId(null);
    }
  }

  return (
    <div className="space-y-4">
      {showModuleHeader ? (
        <PageHeader
          breadcrumbs={customerBookingBreadcrumbs({ moduleIsCurrent: true })}
          title="Customer bookings"
        />
      ) : null}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border border-stone-200 bg-white px-5 py-4 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "ALL" && "ring-2 ring-[#E7AE59] ring-offset-1",
          )}
          onClick={() => setStatusFilter("ALL")}
        >
          <p className="text-xs font-medium text-stone-500">Total bookings</p>
          <p className="mt-1 text-2xl font-semibold text-stone-900">
            {summary?.total_bookings ?? 0}
          </p>
        </button>
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border border-orange-200 bg-orange-50/50 px-5 py-4 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "PENDING_APPROVAL" && "ring-2 ring-[#E7AE59] ring-offset-1",
          )}
          onClick={() => setStatusFilter("PENDING_APPROVAL")}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-orange-500" />
            <p className="text-xs font-medium text-orange-700">Pending</p>
          </div>
          <p className="mt-1 text-2xl font-semibold text-orange-900">{summary?.pending ?? 0}</p>
        </button>
        <button
          type="button"
          className={cn(
            "w-full rounded-xl border border-teal-200 bg-teal-50/50 px-5 py-4 text-left transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:shadow-md",
            statusFilter === "CONFIRMED" && "ring-2 ring-[#E7AE59] ring-offset-1",
          )}
          onClick={() => setStatusFilter("CONFIRMED")}
        >
          <div className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-teal-500" />
            <p className="text-xs font-medium text-teal-700">Checked in</p>
          </div>
          <p className="mt-1 text-2xl font-semibold text-teal-900">{summary?.checked_in ?? 0}</p>
        </button>
        <Link
          to="/analytics/revenue"
          className={cn(
            "block rounded-xl border border-[#E7AE59]/30 bg-[#FDF6EB] px-5 py-4 transition-all",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2",
            "hover:border-[#E7AE59]/60 hover:shadow-md",
          )}
        >
          <p className="text-xs font-medium text-[#8B6520]">Revenue</p>
          <p className="mt-1 text-2xl font-semibold text-[#8B6520]">
            ฿
            {(summary?.revenue ?? 0).toLocaleString(undefined, {
              maximumFractionDigits: 0,
            })}
          </p>
        </Link>
      </div>

      {loadError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
          {loadError}
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50/50 px-3 py-2 md:flex-row md:items-center md:flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full rounded-md border border-stone-200 bg-white py-2 pl-9 pr-3 text-sm"
            placeholder="Search booking reference"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
          className="w-full rounded-md border border-stone-200 bg-white px-3 py-2 text-sm sm:w-[180px]"
        >
          <option value="ALL">All statuses</option>
          <option value="PENDING_APPROVAL">Pending approval</option>
          <option value="APPROVED">Approved</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
        <Button variant="default" size="sm" className="shrink-0 md:ml-auto" onClick={() => setShowCreateDialog(true)}>
          <Plus className="size-4" />
          New booking
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
        <table className="w-full">
          <thead>
            <tr className="border-b border-stone-200 bg-stone-50">
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Reference / Contract</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Unit</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Customer</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Date</th>
              <th className="px-4 py-3 text-right text-xs font-medium uppercase tracking-wider text-stone-500">Amount</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Status</th>
              <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-stone-500">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {loading ? (
              <tr>
                <td className="px-4 py-6 text-sm text-stone-500" colSpan={7}>
                  Loading booking contracts...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td className="px-4 py-6 text-sm text-stone-500" colSpan={7}>
                  No booking contracts found.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr
                  key={r.id}
                  aria-label={`Open booking ${r.booking_reference || r.id}`}
                  className="cursor-pointer transition-colors hover:bg-stone-100"
                  onClick={(e) => {
                    if (!(e.target instanceof HTMLElement)) return;
                    if (
                      e.target.closest(
                        "a, button, input, select, textarea, [role='button'], [role='menuitem']",
                      )
                    ) {
                      return;
                    }
                    navigate(`/bookings/customer-bookings/${r.id}`, {
                      state: { booking: r, from: fromKey },
                    });
                  }}
                >
                  <td className="px-4 py-3">
                    <Link
                      to={`/bookings/customer-bookings/${r.id}`}
                      state={{ booking: r, from: fromKey }}
                      className="font-mono text-sm font-semibold text-stone-900 hover:text-[#D49A42] block"
                    >
                      {r.booking_reference || r.id}
                    </Link>
                    {r.tax_invoice_number && r.tax_invoice_number !== r.booking_reference ? (
                      <span className="font-mono text-[11px] text-stone-500 block">
                        Inv: {r.tax_invoice_number}
                      </span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-700">
                    <span className="font-medium text-stone-900 block">{r.unit_name || r.unit_id || "-"}</span>
                    {r.unit_name && r.unit_id && r.unit_name !== r.unit_id ? (
                      <span className="font-mono text-[11px] text-stone-500">{r.unit_id}</span>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-sm">
                    <p className="font-medium text-stone-900 truncate max-w-[150px]">{r.customer_name || "-"}</p>
                    {r.customer_email ? (
                      <p className="text-[11px] text-stone-500 truncate max-w-[150px]">{r.customer_email}</p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-sm text-stone-700 font-mono">{r.booking_date}</td>
                  <td className="px-4 py-3 text-right text-sm font-medium text-stone-900 font-mono">
                    ฿{r.total_price.toLocaleString()} {r.currency_code}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1 items-start">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${customerStatusBadgeClass(r.status)}`}>
                        {formatCustomerStatus(r.status)}
                      </span>
                      {r.contract_status ? (
                        <span className="text-[10px] font-mono text-stone-400">
                          {r.contract_status}
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          aria-label={`Actions for booking ${r.booking_reference || r.id}`}
                          className="h-8 w-8"
                        >
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem asChild>
                          <Link
                            to={`/bookings/customer-bookings/${r.id}`}
                            state={{ booking: r, from: fromKey }}
                          >
                            <Eye className="size-4" />
                            View detail
                          </Link>
                        </DropdownMenuItem>
                        {canAdminEditCustomerBookingStatus(r.status) ? (
                          <DropdownMenuItem asChild>
                            <Link to={`/bookings/customer-bookings/${r.id}/edit`}>
                              <Pencil className="size-4" />
                              Edit booking
                            </Link>
                          </DropdownMenuItem>
                        ) : null}
                        <DropdownMenuItem onSelect={() => openStatusModal(r)}>
                          <RefreshCw className="size-4" />
                          Change status
                        </DropdownMenuItem>

                        {r.status === "APPROVED" ? (
                          <DropdownMenuItem
                            onSelect={() =>
                              setConfirmAction({
                                id: r.id,
                                nextStatus: "CONFIRMED",
                                title: "Confirm booking?",
                                description: `Check in ${r.booking_reference || r.id}. A day pass also gets its door PIN, which can take up to a minute.`,
                              })
                            }
                          >
                            <CheckCircle2 className="size-4 text-teal-600" />
                            Confirm booking
                          </DropdownMenuItem>
                        ) : null}
                        {r.status === "PENDING_APPROVAL" ? (
                          <>
                            <DropdownMenuItem
                              onSelect={() =>
                                setConfirmAction({
                                  id: r.id,
                                  nextStatus: "APPROVED",
                                  title: "Approve booking?",
                                  description: `Approve ${r.booking_reference || r.id}.`,
                                })
                              }
                            >
                              <CheckCircle2 className="size-4 text-teal-600" />
                              Approve
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              variant="destructive"
                              onSelect={() =>
                                setConfirmAction({
                                  id: r.id,
                                  nextStatus: "REJECTED",
                                  title: "Reject booking?",
                                  description: `Reject ${r.booking_reference || r.id}.`,
                                  destructive: true,
                                })
                              }
                            >
                              <XCircle className="size-4" />
                              Reject
                            </DropdownMenuItem>
                          </>
                        ) : null}
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" onSelect={() => setDeleteRow(r)}>
                          <Trash2 className="size-4" />
                          Delete booking
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        <TablePagination
          page={page}
          pageSize={pageSize}
          totalCount={totalCount}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      <ConfirmAlertModal
        open={deleteRow != null}
        onOpenChange={(open) => {
          if (!open) setDeleteRow(null);
        }}
        title="Delete booking?"
        description={
          deleteRow
            ? `Delete ${deleteRow.booking_reference || deleteRow.id}? Its time slots become available again. Bookings with an issued or paid invoice can't be deleted; cancel them instead.`
            : undefined
        }
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleteRow) return;
          await deleteBooking(deleteRow);
        }}
      />

      <ConfirmAlertModal
        open={confirmAction != null}
        onOpenChange={(open) => {
          if (!open) setConfirmAction(null);
        }}
        title={confirmAction?.title ?? "Confirm action"}
        description={confirmAction?.description}
        destructive={confirmAction?.destructive}
        confirmLabel={savingStatusId != null ? "Please wait…" : "Confirm"}
        pending={savingStatusId != null}
        onConfirm={async () => {
          if (!confirmAction) return;
          await applyStatus(confirmAction.id, confirmAction.nextStatus);
        }}
      />

      <Dialog
        open={statusModalRow != null}
        onOpenChange={(open) => {
          if (!open) setStatusModalRow(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change booking status</DialogTitle>
            <DialogDescription>
              {statusModalRow?.booking_reference?.trim() ||
                (statusModalRow ? `Booking #${statusModalRow.id}` : "")}
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[50vh] space-y-3 overflow-y-auto">
            <p className="text-sm font-medium text-stone-700">New status</p>
            <RadioGroup
              value={statusModalValue}
              onValueChange={(v) => setStatusModalValue(v as CustomerBookingStatus)}
              disabled={
                statusModalRow == null ||
                (savingStatusId != null && savingStatusId === statusModalRow.id)
              }
              className="grid gap-2"
            >
              {CUSTOMER_BOOKING_STATUS_OPTIONS.map((s) => {
                const sid = `cust-booking-status-${s}`;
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
                      <span className="text-sm font-semibold text-stone-900">
                        {formatCustomerStatus(s)}
                      </span>
                      <p className="mt-0.5 text-xs leading-snug text-stone-600">
                        {CUSTOMER_BOOKING_STATUS_DESCRIPTIONS[s]}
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
                statusModalValue === statusModalRow.status ||
                (savingStatusId != null && savingStatusId === statusModalRow.id)
              }
            >
              {statusModalRow && savingStatusId === statusModalRow.id
                ? "Saving…"
                : "Save status"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={doorPinRow != null}
        onOpenChange={(open) => {
          if (!open) setDoorPinRow(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Door PIN</DialogTitle>
            <DialogDescription>
              {[doorPinRow?.booking_reference, doorPinRow?.customer_name].filter(Boolean).join(" · ")}
            </DialogDescription>
          </DialogHeader>
          {doorPinRow ? (
            <WalkInPassPanel
              key={doorPinRow.id}
              bookingReference={doorPinRow.booking_reference}
              initialPass={doorPinRow.walk_in_pass}
            />
          ) : null}
        </DialogContent>
      </Dialog>

      <CustomerBookingFormDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
